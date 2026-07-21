"""
StatsBomb Bronze Ingestion
==========================

Downloads StatsBomb Open Data and stores the raw JSON payloads into
the Bronze layer.

Tables populated:

    bronze.raw_matches
    bronze.raw_lineups
    bronze.raw_events

Usage

python ingest_statsbomb.py
python ingest_statsbomb.py --limit 5
python ingest_statsbomb.py --dry-run

"""

import argparse
import logging
import os
import time
from typing import Any

import psycopg2
import psycopg2.extras
import requests
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)

log = logging.getLogger("statsbomb_bronze")

BASE_URL = "https://raw.githubusercontent.com/statsbomb/open-data/master/data"

REQUEST_TIMEOUT = 30
MAX_RETRIES = 3


# ---------------------------------------------------------------------
# Database URL
# ---------------------------------------------------------------------

def build_database_url():

    if os.getenv("DATABASE_URL"):
        return os.getenv("DATABASE_URL")

    user = os.getenv("DB_USER")
    password = os.getenv("DB_PASSWORD")
    host = os.getenv("DB_HOST")
    port = os.getenv("DB_PORT", "5432")
    db = os.getenv("DB_NAME")

    if all([user, password, host, db]):
        return f"postgresql://{user}:{password}@{host}:{port}/{db}"

    return None


# ---------------------------------------------------------------------
# HTTP Helpers
# ---------------------------------------------------------------------

def fetch_json(url: str) -> Any:

    last_exception = None

    for attempt in range(1, MAX_RETRIES + 1):

        try:

            response = requests.get(
                url,
                timeout=REQUEST_TIMEOUT
            )

            response.raise_for_status()

            return response.json()

        except requests.RequestException as exc:

            last_exception = exc

            wait = attempt * 2

            log.warning(
                "Retry %d/%d after error: %s",
                attempt,
                MAX_RETRIES,
                exc,
            )

            time.sleep(wait)

    raise RuntimeError(
        f"Unable to download {url}"
    ) from last_exception


def get_matches(
    competition_id: int,
    season_id: int
):

    url = (
        f"{BASE_URL}/matches/"
        f"{competition_id}/{season_id}.json"
    )

    return fetch_json(url)


def get_lineups(match_id: int):

    url = f"{BASE_URL}/lineups/{match_id}.json"

    return fetch_json(url)


def get_events(match_id: int):

    url = f"{BASE_URL}/events/{match_id}.json"

    return fetch_json(url)


# ---------------------------------------------------------------------
# Database Helpers
# ---------------------------------------------------------------------

def get_connection(database_url):

    return psycopg2.connect(database_url)


def apply_schema(conn):

    schema_file = os.path.join(
        os.path.dirname(__file__),
        "schema.sql"
    )

    with open(schema_file) as f:
        ddl = f.read()

    with conn.cursor() as cur:
        cur.execute(ddl)

    conn.commit()

    log.info("Schema applied.")


# ---------------------------------------------------------------------
# Bronze Inserts
# ---------------------------------------------------------------------

def insert_raw_match(
    conn,
    match
):

    sql = """
    INSERT INTO bronze.raw_matches
    (
        match_id,
        raw_json
    )

    VALUES
    (
        %s,
        %s
    )

    ON CONFLICT (match_id)

    DO UPDATE SET

        raw_json = EXCLUDED.raw_json,
        ingested_at = CURRENT_TIMESTAMP;
    """

    with conn.cursor() as cur:

        cur.execute(

            sql,

            (

                match["match_id"],

                psycopg2.extras.Json(match)

            )

        )

    conn.commit()


def insert_raw_lineup(

    conn,

    match_id,

    lineups

):

    sql = """
    INSERT INTO bronze.raw_lineups
    (
        match_id,
        raw_json
    )

    VALUES
    (
        %s,
        %s
    )

    ON CONFLICT (match_id)

    DO UPDATE SET

        raw_json = EXCLUDED.raw_json,
        ingested_at = CURRENT_TIMESTAMP;
    """

    with conn.cursor() as cur:

        cur.execute(

            sql,

            (

                match_id,

                psycopg2.extras.Json(lineups)

            )

        )

    conn.commit()


def insert_raw_events(

    conn,

    match_id,

    events

):

    sql = """
    INSERT INTO bronze.raw_events
    (
        match_id,
        raw_json
    )

    VALUES
    (
        %s,
        %s
    )

    ON CONFLICT (match_id)

    DO UPDATE SET

        raw_json = EXCLUDED.raw_json,
        ingested_at = CURRENT_TIMESTAMP;
    """

    with conn.cursor() as cur:

        cur.execute(

            sql,

            (

                match_id,

                psycopg2.extras.Json(events)

            )

        )

    conn.commit()

# ---------------------------------------------------------------------
# Main Ingestion
# ---------------------------------------------------------------------

def run(
    competition_id: int,
    season_id: int,
    database_url: str,
    limit: int | None,
    dry_run: bool,
):

    log.info(
        "Fetching matches for competition=%s season=%s",
        competition_id,
        season_id,
    )

    matches = get_matches(
        competition_id,
        season_id,
    )

    log.info("Found %d matches.", len(matches))

    if limit is not None:
        matches = matches[:limit]
        log.info("Limiting run to %d matches.", limit)

    conn = None

    if not dry_run:

        conn = get_connection(database_url)

        apply_schema(conn)

    for i, match in enumerate(matches, start=1):

        match_id = match["match_id"]

        home = match["home_team"]["home_team_name"]

        away = match["away_team"]["away_team_name"]

        log.info(
            "[%d/%d] %s vs %s (match_id=%s)",
            i,
            len(matches),
            home,
            away,
            match_id,
        )

        try:

            lineups = get_lineups(match_id)

            events = get_events(match_id)

        except Exception as exc:

            log.error(
                "Failed downloading match %s : %s",
                match_id,
                exc,
            )

            continue

        log.info(
            "Downloaded %d lineups and %d events",
            len(lineups),
            len(events),
        )

        if dry_run:
            continue

        try:

            insert_raw_match(
                conn,
                match,
            )

            insert_raw_lineup(
                conn,
                match_id,
                lineups,
            )

            insert_raw_events(
                conn,
                match_id,
                events,
            )

            log.info("Inserted Bronze data.")

        except Exception as exc:

            conn.rollback()

            log.exception(
                "Database error for match %s : %s",
                match_id,
                exc,
            )

            continue

    if conn:

        conn.close()

    log.info("Bronze ingestion completed.")

# ---------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------

def main():

    parser = argparse.ArgumentParser(
        description="StatsBomb Bronze Ingestion"
    )

    parser.add_argument(
        "--competition-id",
        type=int,
        default=11,
        help="StatsBomb competition_id (default: 11 - La Liga)"
    )

    parser.add_argument(
        "--season-id",
        type=int,
        default=27,
        help="StatsBomb season_id (default: 27 - 2015/16)"
    )

    parser.add_argument(
        "--database-url",
        type=str,
        default=build_database_url(),
        help="Postgres connection string"
    )

    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="Only ingest first N matches"
    )

    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Download only, do not write to database"
    )

    args = parser.parse_args()

    if not args.dry_run and not args.database_url:

        parser.error(
            "DATABASE_URL (or DB_* variables) must be supplied."
        )

    run(
        competition_id=args.competition_id,
        season_id=args.season_id,
        database_url=args.database_url,
        limit=args.limit,
        dry_run=args.dry_run,
    )


if __name__ == "__main__":
    main()