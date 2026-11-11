"""
Stage 2: land raw data in S3. Walks data/raw/ and uploads every file to the
bucket under the same relative path (data/raw/stats/123_ts.json ->
s3://bucket/stats/123_ts.json), so the stage path Snowflake reads from
matches the folder layout ingest.py already wrote.

Credentials come from environment variables only (via .env, loaded by
python-dotenv) — never hardcoded, never logged.
"""
import os
from pathlib import Path

import boto3
from dotenv import load_dotenv

load_dotenv()

RAW_DIR = Path(__file__).parent.parent / "data" / "raw"


def upload_all():
    bucket = os.environ["S3_BUCKET_NAME"]
    client = boto3.client(
        "s3",
        region_name=os.environ.get("AWS_REGION", "us-east-1"),
        aws_access_key_id=os.environ["AWS_ACCESS_KEY_ID"],
        aws_secret_access_key=os.environ["AWS_SECRET_ACCESS_KEY"],
    )

    uploaded = 0
    for path in RAW_DIR.rglob("*.json"):
        key = str(path.relative_to(RAW_DIR))
        client.upload_file(str(path), bucket, key)
        uploaded += 1
        print(f"[uploaded] {key}")

    print(f"Done — {uploaded} files uploaded to s3://{bucket}/")


if __name__ == "__main__":
    upload_all()
