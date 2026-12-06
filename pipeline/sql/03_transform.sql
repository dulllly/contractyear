-- Stage 4: transform. Builds the clean, relational tables the analysis
-- stage reads, matching docs/decisions.md:
--   1. Sample: only contract spans of 2+ years (contract_length_years >= 2).
--      "First contract" / "extended early" / "waived before the season
--      finished" are NOT filtered here - contracts.py only ever stores
--      verified, qualifying contracts, so every contract reaching this
--      pipeline is already in scope.
--   2. Baseline: a contract year is compared to the AVERAGE OF THE PRIOR
--      SEASONS OF THAT SAME CONTRACT ONLY (never seasons after it, never
--      seasons from a different contract/team/career stage).
--   3. Minimum games: every season used - the contract year AND every
--      baseline season - needs 50+ games played (MIN_GAMES_PLAYED in
--      src/analytics/contractYear.js), so an injury-shortened season can't
--      skew either side of the comparison.
--   4. Per-36 stats are computed alongside per-game stats, to control for
--      a player's minutes/role changing between seasons.
--   5. The z-score is computed from the POPULATION spread of every
--      season-to-season point change in the whole sample (contract years
--      and non-contract years alike) - not each player's own spread - so a
--      player with only one prior season still gets a valid z-score.

-- --- CLEAN.CONTRACTS: one row per contract, not per player ---
-- ingest.py is an append-only audit trail (it never deletes a prior
-- snapshot), so RAW.CONTRACTS can hold more than one contracts_*.json
-- batch - e.g. an older sample from before a roster rebuild, sitting next
-- to the current one. file_name's timestamp suffix sorts correctly as a
-- string, so MAX(file_name) is always the most recently fetched snapshot;
-- restricting to just that file means only the CURRENT roster ever reaches
-- CLEAN.CONTRACTS, and any player not in it is automatically excluded from
-- every table that joins to this one, however stale data about them (e.g.
-- old PLAYER_STATS rows) might still be sitting in RAW/CLEAN.SEASONS.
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
     LATERAL FLATTEN(INPUT => r.raw_json:contracts) ct
WHERE r.file_name = (SELECT MAX(file_name) FROM RAW.CONTRACTS);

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
        entry:stats[ARRAY_POSITION('avgMinutes'::VARIANT, names_arr)]::FLOAT AS minutes,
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
    minutes,
    points,
    rebounds,
    assists,
    -- TS% = PTS / (2 * (FGA + 0.44 * FTA)) * 100, same formula as
    -- src/data/espnApi.js, since ESPN doesn't expose TS% directly.
    CASE
        WHEN (COALESCE(fga, 0) + 0.44 * COALESCE(fta, 0)) > 0
        THEN ROUND(points / (2 * (fga + 0.44 * fta)) * 100, 1)
        ELSE 0
    END AS true_shooting_pct,
    -- Per-36 rates, same formula as toPer36() in
    -- src/analytics/contractYear.js: statPerGame * (36 / minutesPerGame).
    CASE WHEN minutes > 0 THEN points * (36.0 / minutes) ELSE 0 END AS points_per_36,
    CASE WHEN minutes > 0 THEN rebounds * (36.0 / minutes) ELSE 0 END AS rebounds_per_36,
    CASE WHEN minutes > 0 THEN assists * (36.0 / minutes) ELSE 0 END AS assists_per_36
FROM parsed
-- MIN_GAMES_PLAYED: matches contractYear.js - drops a season from both
-- sides of every comparison (as the season itself and as baseline input)
-- if it had fewer than 50 games played.
WHERE games_played >= 50;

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
    s.points_per_36,
    s.rebounds_per_36,
    s.assists_per_36,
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
    AVG(points_per_36) OVER (
        PARTITION BY espn_id, contract_seq ORDER BY season_year
        ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
    ) AS baseline_points_per_36
FROM CLEAN.CONTRACT_SEASONS;

-- --- CLEAN.POINT_CHANGES: every season-to-season point change, with a
-- valid prior-season baseline, across the whole sample (contract years AND
-- non-contract years alike). This is the POPULATION the z-score below is
-- measured against - see the file header and docs/decisions.md.
CREATE OR REPLACE TABLE CLEAN.POINT_CHANGES AS
SELECT
    *,
    points - baseline_points AS points_delta
FROM CLEAN.BASELINES
WHERE baseline_points IS NOT NULL;

-- --- CLEAN.CONTRACT_YEAR_DELTAS: the final per-contract test rows ---
-- One row per qualifying contract (2+ years, at least one prior season to
-- compare against) per player — this is what Stage 5's Python analysis
-- reads. `population_stats` is computed from the UNFILTERED
-- CLEAN.POINT_CHANGES (every season-to-season change, contract years and
-- non-contract years alike) and cross-joined in, so filtering down to
-- contract years below doesn't shrink the population the z-score is
-- measured against - a window function's OVER() clause here would've
-- been computed AFTER the WHERE filter already ran, which would've
-- wrongly narrowed the population to just the contract years.
CREATE OR REPLACE TABLE CLEAN.CONTRACT_YEAR_DELTAS AS
WITH population_stats AS (
    SELECT
        AVG(points_delta) AS pop_mean_points_delta,
        STDDEV_POP(points_delta) AS pop_stddev_points_delta
    FROM CLEAN.POINT_CHANGES
)
SELECT
    pc.espn_id,
    pc.player_name,
    pc.season_year,
    pc.contract_seq,
    pc.contract_length_years,
    pc.points_delta,
    pc.rebounds - pc.baseline_rebounds AS rebounds_delta,
    pc.assists - pc.baseline_assists AS assists_delta,
    pc.true_shooting_pct - pc.baseline_ts_pct AS ts_delta,
    pc.points_per_36 - pc.baseline_points_per_36 AS points_per_36_delta,
    CASE
        WHEN ps.pop_stddev_points_delta > 0
        THEN (pc.points_delta - ps.pop_mean_points_delta) / ps.pop_stddev_points_delta
        ELSE NULL
    END AS points_zscore
FROM CLEAN.POINT_CHANGES pc
CROSS JOIN population_stats ps
WHERE pc.is_contract_year = TRUE
  AND pc.contract_length_years >= 2;
