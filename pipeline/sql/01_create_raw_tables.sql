-- Stage 3: raw landing tables. Each row is one untouched JSON file plus the
-- filename Snowflake read it from (used downstream to recover which player
-- a stats file belongs to, since ESPN's response body has no athlete id in
-- it — only the filename ingest.py wrote does).
CREATE SCHEMA IF NOT EXISTS RAW;
CREATE SCHEMA IF NOT EXISTS CLEAN;

CREATE OR REPLACE TABLE RAW.PLAYER_STATS (
    file_name STRING,
    raw_json VARIANT,
    loaded_at TIMESTAMP_NTZ DEFAULT CURRENT_TIMESTAMP()
);

CREATE OR REPLACE TABLE RAW.CONTRACTS (
    file_name STRING,
    raw_json VARIANT,
    loaded_at TIMESTAMP_NTZ DEFAULT CURRENT_TIMESTAMP()
);
