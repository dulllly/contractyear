-- Stage 3: point Snowflake at the S3 bucket and bulk-load every raw file.
-- An external stage is just Snowflake's pointer to a folder of files it
-- doesn't own (here, the S3 bucket) that COPY INTO can read from in one
-- bulk operation instead of inserting rows one at a time.
--
-- {aws_key_id} / {aws_secret_key} / {s3_bucket} are substituted by
-- run_snowflake_sql.py from environment variables at run time — this file
-- on disk never contains a real credential.
--
-- Inline CREDENTIALS is the quickest way to connect a stage to S3, used
-- here because this is a one-time demo. The production-correct version
-- (no static keys stored in Snowflake at all) is an AWS "Storage
-- Integration" backed by an IAM role trust relationship — noted as a
-- follow-up in docs/decisions.md, not built for this demo.
CREATE OR REPLACE FILE FORMAT RAW.JSON_OBJECT_FORMAT
    TYPE = JSON
    STRIP_OUTER_ARRAY = FALSE;

CREATE OR REPLACE FILE FORMAT RAW.JSON_ARRAY_FORMAT
    TYPE = JSON
    STRIP_OUTER_ARRAY = TRUE;

CREATE OR REPLACE STAGE RAW.CONTRACTYEAR_STAGE
    URL = 's3://{s3_bucket}/'
    CREDENTIALS = (AWS_KEY_ID = '{aws_key_id}' AWS_SECRET_KEY = '{aws_secret_key}')
    FILE_FORMAT = RAW.JSON_OBJECT_FORMAT;

-- Each stats file is one JSON object (one player) -> one row.
COPY INTO RAW.PLAYER_STATS (file_name, raw_json)
FROM (
    SELECT METADATA$FILENAME, $1
    FROM @RAW.CONTRACTYEAR_STAGE/stats/
)
PATTERN = '.*[.]json'
FILE_FORMAT = RAW.JSON_OBJECT_FORMAT
ON_ERROR = 'ABORT_STATEMENT';

-- The contracts snapshot is one JSON array (one entry per player in
-- contracts.py) -> STRIP_OUTER_ARRAY splits it into one row per player.
COPY INTO RAW.CONTRACTS (file_name, raw_json)
FROM (
    SELECT METADATA$FILENAME, $1
    FROM @RAW.CONTRACTYEAR_STAGE/contracts/
)
PATTERN = '.*[.]json'
FILE_FORMAT = RAW.JSON_ARRAY_FORMAT
ON_ERROR = 'ABORT_STATEMENT';
