-- Stage 4: transform. Builds the clean, relational tables the analysis
-- stage reads, and implements the two methodology fixes from the project's
-- design discussion:
--   1. Sample: only contract spans of 2+ years (contract_length_years >= 2).
--      KNOWN GAP: "non-rookie" is not yet enforced here because the
--      contracts dataset has no draft-year / rookie-scale flag to filter
--      on. Documented in docs/decisions.md as a follow-up, not silently
--      ignored.
--   2. Baseline: a contract year is compared to the AVERAGE OF THE PRIOR
--      SEASONS OF THAT SAME CONTRACT ONLY (never seasons after it, never
--      seasons from a different contract/team/career stage).

-- --- CLEAN.CONTRACTS: one row per contract, not per player ---
CREATE OR REPLACE TABLE CLEAN.CONTRACTS AS
SELECT
    r.raw_json:espnId::STRING AS espn_id,
    r.raw_json:name::STRING AS player_name,
    ct.value:startYear::INT AS start_year,
    ct.value:endYear::INT AS end_year,
    ct.value:totalValue::NUMBER AS total_value,
    ct.value:team::STRING AS team,
    ct.value:endYear::INT - ct.value:startYear::INT + 1 AS contract_length_years,
    ROW_NUMBER() OVER (
        PARTITION BY r.raw_json:espnId::STRING
        ORDER BY ct.value:startYear::INT
    ) AS contract_seq
FROM RAW.CONTRACTS r,
     LATERAL FLATTEN(INPUT => r.raw_json:contracts) ct;

-- --- CLEAN.SEASONS: one row per player per season ---
-- ESPN's response has no athlete id in the JSON body itself, so it's
-- recovered from the filename Snowflake staged it from (METADATA$FILENAME
-- captured as file_name during COPY INTO in 02_stage_and_copy.sql).
-- `names` and `stats` are two parallel arrays (shared field-name list, then
-- per-season values) rather than named keys, so ARRAY_POSITION finds the
-- index of each stat we need instead of assuming a fixed position.
CREATE OR REPLACE TABLE CLEAN.SEASONS AS
WITH source AS (
    SELECT
        SPLIT_PART(SPLIT_PART(file_name, '/', -1), '_', 1) AS espn_id,
        raw_json
    FROM RAW.PLAYER_STATS
),
averages_category AS (
    SELECT espn_id, cat.value AS category
    FROM source,
         LATERAL FLATTEN(INPUT => raw_json:categories) cat
    WHERE cat.value:name::STRING = 'averages'
),
stat_entries AS (
    SELECT
        espn_id,
        category:names AS names_arr,
        stat.value AS entry
    FROM averages_category,
         LATERAL FLATTEN(INPUT => category:statistics) stat
),
parsed AS (
    SELECT
        espn_id,
        entry:season:year::INT AS season_year,
        entry:stats[ARRAY_POSITION('gamesPlayed'::VARIANT, names_arr)]::FLOAT AS games_played,
        entry:stats[ARRAY_POSITION('avgPoints'::VARIANT, names_arr)]::FLOAT AS points,
        entry:stats[ARRAY_POSITION('avgRebounds'::VARIANT, names_arr)]::FLOAT AS rebounds,
        entry:stats[ARRAY_POSITION('avgAssists'::VARIANT, names_arr)]::FLOAT AS assists,
        NULLIF(SPLIT_PART(
            entry:stats[ARRAY_POSITION('avgFieldGoalsMade-avgFieldGoalsAttempted'::VARIANT, names_arr)]::STRING,
            '-', 2
        ), '')::FLOAT AS fga,
        NULLIF(SPLIT_PART(
            entry:stats[ARRAY_POSITION('avgFreeThrowsMade-avgFreeThrowsAttempted'::VARIANT, names_arr)]::STRING,
            '-', 2
        ), '')::FLOAT AS fta
    FROM stat_entries
    -- Collapses mid-season-trade split rows down to one row per season,
    -- keeping the combined row (it always has the higher games_played) —
    -- same fix as `collapseSeasonSplits`, duplicated four times in the
    -- JS app, done once here in SQL instead.
    QUALIFY ROW_NUMBER() OVER (
        PARTITION BY espn_id, season_year ORDER BY games_played DESC
    ) = 1
)
SELECT
    espn_id,
    season_year,
    games_played,
    points,
    rebounds,
    assists,
    -- TS% = PTS / (2 * (FGA + 0.44 * FTA)) * 100, same formula as
    -- src/data/espnApi.js, since ESPN doesn't expose TS% directly.
    CASE
        WHEN (COALESCE(fga, 0) + 0.44 * COALESCE(fta, 0)) > 0
        THEN ROUND(points / (2 * (fga + 0.44 * fta)) * 100, 1)
        ELSE 0
    END AS true_shooting_pct
FROM parsed;

-- --- CLEAN.CONTRACT_SEASONS: join seasons to the contract covering them ---
CREATE OR REPLACE TABLE CLEAN.CONTRACT_SEASONS AS
SELECT
    s.espn_id,
    c.player_name,
    s.season_year,
    s.points,
    s.rebounds,
    s.assists,
    s.true_shooting_pct,
    c.contract_seq,
    c.start_year,
    c.end_year,
    c.contract_length_years,
    (s.season_year = c.end_year) AS is_contract_year
FROM CLEAN.SEASONS s
JOIN CLEAN.CONTRACTS c
    ON s.espn_id = c.espn_id
   AND s.season_year BETWEEN c.start_year AND c.end_year;

-- --- CLEAN.BASELINES: the methodology fix lives in this window frame ---
-- ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING means "every row before
-- this one, never this row or any row after it" — scoped per
-- (espn_id, contract_seq), so a contract's walk year is only ever compared
-- to the seasons that came before it IN THAT SAME CONTRACT. No look-ahead,
-- no mixing in a different contract/team/career stage.
CREATE OR REPLACE TABLE CLEAN.BASELINES AS
SELECT
    *,
    AVG(points) OVER (
        PARTITION BY espn_id, contract_seq ORDER BY season_year
        ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
    ) AS baseline_points,
    AVG(rebounds) OVER (
        PARTITION BY espn_id, contract_seq ORDER BY season_year
        ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
    ) AS baseline_rebounds,
    AVG(assists) OVER (
        PARTITION BY espn_id, contract_seq ORDER BY season_year
        ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
    ) AS baseline_assists,
    AVG(true_shooting_pct) OVER (
        PARTITION BY espn_id, contract_seq ORDER BY season_year
        ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
    ) AS baseline_ts_pct,
    -- Population stddev (divide by N, not N-1) to match zScore() in
    -- src/analytics/statistics.js.
    STDDEV_POP(points) OVER (
        PARTITION BY espn_id, contract_seq ORDER BY season_year
        ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
    ) AS baseline_points_stddev
FROM CLEAN.CONTRACT_SEASONS;

-- --- CLEAN.CONTRACT_YEAR_DELTAS: the final per-contract test rows ---
-- One row per qualifying contract (2+ years, at least one prior season to
-- compare against) per player — this is what Stage 5's Python analysis
-- reads.
CREATE OR REPLACE TABLE CLEAN.CONTRACT_YEAR_DELTAS AS
SELECT
    espn_id,
    player_name,
    season_year,
    contract_seq,
    contract_length_years,
    points - baseline_points AS points_delta,
    rebounds - baseline_rebounds AS rebounds_delta,
    assists - baseline_assists AS assists_delta,
    true_shooting_pct - baseline_ts_pct AS ts_delta,
    CASE
        WHEN baseline_points_stddev > 0
        THEN (points - baseline_points) / baseline_points_stddev
        ELSE NULL
    END AS points_zscore
FROM CLEAN.BASELINES
WHERE is_contract_year = TRUE
  AND contract_length_years >= 2
  AND baseline_points IS NOT NULL;
