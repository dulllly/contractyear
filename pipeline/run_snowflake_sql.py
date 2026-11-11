"""
Stage 3-4 runner (demo mode only — see docs/decisions.md). Connects to the
Snowflake trial account, makes sure a small warehouse/database exist, then
runs the sql/ files in order. 02_stage_and_copy.sql has {aws_key_id} /
{aws_secret_key} / {s3_bucket} placeholders that get filled in from
environment variables right before that one statement runs — the
credential values never touch disk and never get printed.
"""
import os
from pathlib import Path

import snowflake.connector
from dotenv import load_dotenv

load_dotenv()

SQL_DIR = Path(__file__).parent / "sql"
WAREHOUSE = os.environ.get("SNOWFLAKE_WAREHOUSE", "CONTRACTYEAR_WH")
DATABASE = os.environ.get("SNOWFLAKE_DATABASE", "CONTRACTYEAR")


def connect():
    return snowflake.connector.connect(
        account=os.environ["SNOWFLAKE_ACCOUNT"],
        user=os.environ["SNOWFLAKE_USER"],
        password=os.environ["SNOWFLAKE_PASSWORD"],
    )


def ensure_warehouse_and_database(cur):
    cur.execute(
        f"CREATE WAREHOUSE IF NOT EXISTS {WAREHOUSE} "
        "WAREHOUSE_SIZE = 'XSMALL' AUTO_SUSPEND = 60 AUTO_RESUME = TRUE INITIALLY_SUSPENDED = TRUE"
    )
    cur.execute(f"CREATE DATABASE IF NOT EXISTS {DATABASE}")
    cur.execute(f"USE WAREHOUSE {WAREHOUSE}")
    cur.execute(f"USE DATABASE {DATABASE}")


def run_sql_file(conn, path: Path):
    sql_text = path.read_text()

    if path.name == "02_stage_and_copy.sql":
        sql_text = sql_text.format(
            aws_key_id=os.environ["AWS_ACCESS_KEY_ID"],
            aws_secret_key=os.environ["AWS_SECRET_ACCESS_KEY"],
            s3_bucket=os.environ["S3_BUCKET_NAME"],
        )

    print(f"--- running {path.name} ---")
    for cursor in conn.execute_string(sql_text):
        for row in cursor:
            print(row)


def main():
    conn = connect()
    try:
        ensure_warehouse_and_database(conn.cursor())
        for sql_file in sorted(SQL_DIR.glob("*.sql")):
            run_sql_file(conn, sql_file)
        print("Done.")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
