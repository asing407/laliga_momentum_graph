"""
Layer 1: La Liga 2020/21 fixture ingestion (API-Football -> Postgres)
=======================================================================
Adapted from the existing Premier League 2023/24 fetch script. Same
retry/validation/logging pattern; retargeted to:
  - league=140 (La Liga) instead of 39 (Premier League)
  - season=2020 (the 2020/21 season) instead of 2023
  - writes to Postgres (layer1.fixtures) instead of a CSV, so it lines up
    with the StatsBomb Layer 2 ingest which also writes to Postgres

Usage:
    export SPORTS_API_KEY="your-api-football-key"
    export DATABASE_URL="postgresql://user:pass@host:5432/dbname"
    python fetch_laliga_fixtures.py
    python fetch_laliga_fixtures.py --dry-run      # fetch + validate only, also writes CSV as backup
    python fetch_laliga_fixtures.py --matchdays 1 5  # only matchdays 1-5, for a quick test
"""

import argparse
import logging
import os
import time
from typing import Dict, List, Optional

import pandas as pd
import psycopg2
import psycopg2.extras
import requests
from dotenv import load_dotenv
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('fetch_laliga_fixtures.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

load_dotenv()

SPORTS_API_KEY = os.getenv("SPORTS_API_KEY")
BASE_URL = "https://v3.football.api-sports.io"
HEADERS = {"x-apisports-key": SPORTS_API_KEY}

LEAGUE_ID = 140    # La Liga
SEASON = 2020      # 2020/21 season -- matches StatsBomb's Barcelona-season open data


def build_database_url() -> Optional[str]:
    """
    Resolve a Postgres connection string. Prefers DATABASE_URL if set;
    otherwise builds one from discrete DB_USER/DB_PASSWORD/DB_HOST/DB_PORT/DB_NAME
    vars (the convention already used in this project's .env).
    """
    if os.environ.get("DATABASE_URL"):
        return os.environ["DATABASE_URL"]

    user = os.environ.get("DB_USER")
    password = os.environ.get("DB_PASSWORD")
    host = os.environ.get("DB_HOST")
    port = os.environ.get("DB_PORT", "5432")
    name = os.environ.get("DB_NAME")

    if all([user, password, host, name]):
        return f"postgresql://{user}:{password}@{host}:{port}/{name}"

    return None



def get_retry_session(retries=3, backoff_factor=0.5):
    """Create requests session with automatic retry logic"""
    session = requests.Session()
    retry = Retry(
        total=retries,
        read=retries,
        connect=retries,
        backoff_factor=backoff_factor,
        status_forcelist=(500, 502, 504, 429)
    )
    adapter = HTTPAdapter(max_retries=retry)
    session.mount('http://', adapter)
    session.mount('https://', adapter)
    return session


def validate_match_record(match: Dict) -> bool:
    """Validate that a match record has all required fields"""
    required_fields = ['fixture', 'teams', 'goals']

    try:
        for field in required_fields:
            if field not in match:
                logger.warning(f"Missing required field: {field}")
                return False

        if not match['teams'].get('home') or not match['teams'].get('away'):
            logger.warning("Missing team information")
            return False

        if match['goals'].get('home') is None or match['goals'].get('away') is None:
            logger.warning("Missing goals information")
            return False

        return True

    except Exception as e:
        logger.error(f"Validation error: {str(e)}")
        return False


def fetch_matchday(session: requests.Session, matchday: int, max_retries: int = 3) -> List[Dict]:
    """Fetch matches for a specific La Liga 2020/21 matchday with retry logic"""

    params = {
        "league": str(LEAGUE_ID),
        "season": str(SEASON),
        "round": f"Regular Season - {matchday}"
    }

    for attempt in range(max_retries):
        try:
            response = session.get(
                f"{BASE_URL}/fixtures",
                headers=HEADERS,
                params=params,
                timeout=10
            )

            response.raise_for_status()
            data = response.json()

            if "response" not in data:
                logger.error(f"Matchday {matchday}: Invalid response structure")
                return []

            fixtures = data["response"]
            valid_fixtures = [f for f in fixtures if validate_match_record(f)]

            if len(valid_fixtures) != len(fixtures):
                logger.warning(f"Matchday {matchday}: {len(fixtures) - len(valid_fixtures)} invalid records filtered")

            logger.info(f"✅ Matchday {matchday}/38 — {len(valid_fixtures)} matches fetched")
            return valid_fixtures

        except requests.exceptions.HTTPError as e:
            if e.response.status_code == 429:
                wait_time = (attempt + 1) * 10
                logger.warning(f"Rate limit hit. Waiting {wait_time}s before retry {attempt + 1}/{max_retries}")
                time.sleep(wait_time)
            else:
                logger.error(f"HTTP error on matchday {matchday}: {str(e)}")
                if attempt == max_retries - 1:
                    return []

        except requests.exceptions.ConnectionError as e:
            logger.error(f"Connection error on matchday {matchday}: {str(e)}")
            if attempt < max_retries - 1:
                time.sleep((attempt + 1) * 2)
            else:
                return []

        except requests.exceptions.Timeout as e:
            logger.error(f"Timeout on matchday {matchday}: {str(e)}")
            if attempt < max_retries - 1:
                time.sleep((attempt + 1) * 2)
            else:
                return []

        except Exception as e:
            logger.error(f"Unexpected error on matchday {matchday}: {str(e)}")
            return []

    logger.error(f"❌ Matchday {matchday} failed after {max_retries} attempts")
    return []


def parse_match_record(match: Dict) -> Optional[Dict]:
    """Parse raw API response into a structured record for layer1.fixtures"""
    try:
        return {
            "fixture_id": match["fixture"]["id"],
            "league_id": LEAGUE_ID,
            "season": SEASON,
            "match_date": match["fixture"]["date"],
            "matchday": match["league"]["round"].split(" - ")[-1] if "league" in match else None,
            "home_team": match["teams"]["home"]["name"],
            "away_team": match["teams"]["away"]["name"],
            "home_goals": match["goals"]["home"],
            "away_goals": match["goals"]["away"],
            "status": match["fixture"]["status"]["long"],
            "venue": match["fixture"]["venue"]["name"] if match["fixture"]["venue"] else "Unknown",
            "referee": match["fixture"]["referee"] if match["fixture"]["referee"] else "Unknown"
        }
    except KeyError as e:
        logger.error(f"Error parsing match record: Missing key {str(e)}")
        return None


def fetch_all_matches(matchday_range: Optional[List[int]] = None) -> List[Dict]:
    """Fetch La Liga 2020/21 matches with error handling"""

    if not SPORTS_API_KEY:
        logger.error("SPORTS_API_KEY not found in environment variables!")
        raise ValueError("Missing API key")

    matchdays = matchday_range or list(range(1, 39))

    logger.info("=" * 50)
    logger.info(f"Fetching La Liga 2020/21 Season (matchdays {matchdays[0]}-{matchdays[-1]})")
    logger.info("=" * 50)

    session = get_retry_session()
    all_records = []
    failed_matchdays = []

    for matchday in matchdays:
        fixtures = fetch_matchday(session, matchday)

        if not fixtures:
            failed_matchdays.append(matchday)
            logger.warning(f"No data retrieved for matchday {matchday}")
            continue

        for match in fixtures:
            parsed = parse_match_record(match)
            if parsed:
                all_records.append(parsed)

        time.sleep(7)  # Rate limiting

    expected = len(matchdays) * 10  # 20 teams -> 10 matches per matchday
    logger.info(f"\n{'=' * 50}")
    logger.info("Fetch Summary:")
    logger.info(f"  Total matches: {len(all_records)}")
    logger.info(f"  Expected: ~{expected}")
    if expected:
        logger.info(f"  Success rate: {(len(all_records)/expected)*100:.1f}%")

    if failed_matchdays:
        logger.warning(f"  Failed matchdays: {failed_matchdays}")

    logger.info(f"{'=' * 50}\n")

    return all_records


def dedupe_and_validate(records: List[Dict]) -> pd.DataFrame:
    """Data quality pass, shared by both the CSV backup and DB load paths"""
    if not records:
        logger.error("No records to save!")
        raise ValueError("Empty records list")

    df = pd.DataFrame(records)

    initial_count = len(df)
    df = df.drop_duplicates(subset=['fixture_id'], keep='first')
    duplicates_removed = initial_count - len(df)
    if duplicates_removed > 0:
        logger.warning(f"Removed {duplicates_removed} duplicate records")

    critical_cols = ['fixture_id', 'home_team', 'away_team', 'home_goals', 'away_goals']
    null_counts = df[critical_cols].isnull().sum()
    if null_counts.any():
        logger.warning(f"Null values found:\n{null_counts[null_counts > 0]}")

    return df


def save_csv_backup(df: pd.DataFrame, path: str = "laliga_2020_21_fixtures_raw.csv"):
    df.to_csv(path, index=False)
    logger.info(f"✅ CSV backup saved: {len(df)} rows -> {path}")


def load_to_postgres(df: pd.DataFrame, database_url: str, schema_path: str):
    conn = psycopg2.connect(database_url)
    with open(schema_path) as f:
        with conn.cursor() as cur:
            cur.execute(f.read())
    conn.commit()

    sql = """
        INSERT INTO layer1.fixtures (
            fixture_id, league_id, season, match_date, matchday,
            home_team, away_team, home_goals, away_goals, status, venue, referee
        ) VALUES %s
        ON CONFLICT (fixture_id) DO UPDATE SET
            home_goals = EXCLUDED.home_goals,
            away_goals = EXCLUDED.away_goals,
            status = EXCLUDED.status,
            loaded_at = now()
    """
    cols = ["fixture_id", "league_id", "season", "match_date", "matchday",
            "home_team", "away_team", "home_goals", "away_goals", "status", "venue", "referee"]
    values = [tuple(row[c] for c in cols) for _, row in df.iterrows()]

    with conn.cursor() as cur:
        psycopg2.extras.execute_values(cur, sql, values)
    conn.commit()
    conn.close()
    logger.info(f"✅ Loaded {len(df)} fixtures into Postgres (layer1.fixtures)")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database-url", type=str, default=build_database_url())
    parser.add_argument("--matchdays", type=int, nargs=2, metavar=("START", "END"),
                         help="Only fetch matchdays START..END, e.g. --matchdays 1 5")
    parser.add_argument("--dry-run", action="store_true",
                         help="Fetch, validate, and write CSV backup only -- skip Postgres load")
    args = parser.parse_args()

    if not args.dry_run and not args.database_url:
        parser.error("--database-url or DATABASE_URL env var is required unless --dry-run is set")

    matchday_range = list(range(args.matchdays[0], args.matchdays[1] + 1)) if args.matchdays else None

    try:
        records = fetch_all_matches(matchday_range)
        df = dedupe_and_validate(records)
        save_csv_backup(df)  # always keep a CSV backup regardless of DB load

        if not args.dry_run:
            schema_path = os.path.join(os.path.dirname(__file__), "layer1_schema.sql")
            load_to_postgres(df, args.database_url, schema_path)

        logger.info("Pipeline completed successfully! 🎉")

    except Exception as e:
        logger.error(f"Pipeline failed: {str(e)}")
        raise


if __name__ == "__main__":
    main()