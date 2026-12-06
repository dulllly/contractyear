"""
Stage 5 (sanity check, not a pipeline stage): queries
CLEAN.CONTRACT_YEAR_DELTAS and prints the same summary numbers the
Leaderboard page shows, computed from `src/analytics/contractYear.js`
against live ESPN data. If the two don't roughly match, the SQL transform
and the JS analytics have drifted apart somewhere.
"""
import os

import snowflake.connector
from dotenv import load_dotenv

load_dotenv()

WAREHOUSE = os.environ.get("SNOWFLAKE_WAREHOUSE", "CONTRACTYEAR_WH")
DATABASE = os.environ.get("SNOWFLAKE_DATABASE", "CONTRACTYEAR")

QUERY = """
SELECT
    COUNT(*) AS sample_size,
    COUNT(DISTINCT espn_id) AS player_count,
    AVG(points_delta) AS avg_points_delta,
    AVG(points_per_36_delta) AS avg_points_per_36_delta,
    AVG(points_zscore) AS avg_points_zscore
FROM CLEAN.CONTRACT_YEAR_DELTAS
"""


def main():
    conn = snowflake.connector.connect(
        account=os.environ["SNOWFLAKE_ACCOUNT"],
        user=os.environ["SNOWFLAKE_USER"],
        password=os.environ["SNOWFLAKE_PASSWORD"],
        warehouse=WAREHOUSE,
        database=DATABASE,
    )
    try:
        cur = conn.cursor()
        cur.execute(QUERY)
        columns = [col[0] for col in cur.description]
        row = cur.fetchone()
        for name, value in zip(columns, row):
            print(f"{name}: {value}")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
