"""
Stage 1: Ingest. Pulls ESPN's public per-athlete stats endpoint for every
player in contracts.py and writes the response body unchanged to
data/raw/stats/, one timestamped file per player. Also snapshots the
hand-curated contracts dataset the same way, so every raw input to the
pipeline has a timestamped, unmodified copy on disk.

Raw files are not committed to git (see .gitignore) and not touched by
this script again once written — later stages read them, they never
rewrite them. This keeps a real audit trail: if a number downstream looks
wrong, you can open the exact raw file that produced it.
"""
import json
import time
from datetime import datetime, timezone
from pathlib import Path

import requests

from contracts import CONTRACTS

STATS_URL = "https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba/athletes/{athlete_id}/stats"
RAW_DIR = Path(__file__).parent.parent / "data" / "raw"
MAX_AGE_HOURS = 24


def _latest_file(folder: Path, prefix: str) -> Path | None:
    if not folder.exists():
        return None
    matches = sorted(folder.glob(f"{prefix}_*.json"))
    return matches[-1] if matches else None


def _is_fresh(path: Path) -> bool:
    age_hours = (time.time() - path.stat().st_mtime) / 3600
    return age_hours < MAX_AGE_HOURS


def _timestamp() -> str:
    return datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")


def fetch_player_stats(espn_id: str) -> dict:
    response = requests.get(STATS_URL.format(athlete_id=espn_id), timeout=15)
    response.raise_for_status()
    return response.json()


def ingest_player_stats():
    folder = RAW_DIR / "stats"
    folder.mkdir(parents=True, exist_ok=True)

    for player in CONTRACTS:
        espn_id = player["espnId"]
        cached = _latest_file(folder, espn_id)
        if cached and _is_fresh(cached):
            print(f"[cache] {player['name']} ({espn_id}) — using {cached.name}")
            continue

        try:
            data = fetch_player_stats(espn_id)
        except requests.RequestException as error:
            print(f"[error] {player['name']} ({espn_id}) — {error}")
            continue

        out_path = folder / f"{espn_id}_{_timestamp()}.json"
        out_path.write_text(json.dumps(data))
        print(f"[fetched] {player['name']} ({espn_id}) -> {out_path.name}")


def snapshot_contracts():
    folder = RAW_DIR / "contracts"
    folder.mkdir(parents=True, exist_ok=True)

    cached = _latest_file(folder, "contracts")
    if cached and _is_fresh(cached):
        print(f"[cache] contracts — using {cached.name}")
        return

    out_path = folder / f"contracts_{_timestamp()}.json"
    out_path.write_text(json.dumps(CONTRACTS))
    print(f"[snapshot] contracts -> {out_path.name}")


if __name__ == "__main__":
    snapshot_contracts()
    ingest_player_stats()
