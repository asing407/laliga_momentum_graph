import os
import psycopg2
import psycopg2.extras
from dotenv import load_dotenv

load_dotenv()


def get_connection():
    return psycopg2.connect(
        host=os.getenv("DB_HOST"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        port=os.getenv("DB_PORT"),
        dbname=os.getenv("DB_NAME"),
    )


conn = get_connection()
cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)

###############################################################
# Teams
###############################################################

cur.execute("""
SELECT raw_json
FROM bronze.raw_matches;
""")

teams = {}

for row in cur.fetchall():
    match = row["raw_json"]

    home = match["home_team"]
    away = match["away_team"]

    teams[home["home_team_id"]] = home["home_team_name"]
    teams[away["away_team_id"]] = away["away_team_name"]

rows = [(k, v) for k, v in teams.items()]

psycopg2.extras.execute_values(
    cur,
    """
    INSERT INTO silver.teams(team_id,team_name)
    VALUES %s
    ON CONFLICT(team_id)
    DO UPDATE SET
        team_name = EXCLUDED.team_name;
    """,
    rows,
)

conn.commit()

###############################################################
# Matches
###############################################################

cur.execute("""
SELECT raw_json
FROM bronze.raw_matches;
""")

for row in cur.fetchall():

    m = row["raw_json"]

    cur.execute(
        """
        INSERT INTO silver.matches(
            match_id,
            competition_id,
            season_id,
            match_date,
            kick_off,
            match_week,
            home_team_id,
            away_team_id,
            home_score,
            away_score,
            stadium_name,
            referee_name,
            competition_stage
        )
        VALUES(
            %s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s
        )
        ON CONFLICT(match_id)
        DO UPDATE SET
            home_score=EXCLUDED.home_score,
            away_score=EXCLUDED.away_score;
        """,
        (
            m["match_id"],
            m["competition"]["competition_id"],
            m["season"]["season_id"],
            m["match_date"],
            m["kick_off"],
            m["match_week"],
            m["home_team"]["home_team_id"],
            m["away_team"]["away_team_id"],
            m["home_score"],
            m["away_score"],
            (m.get("stadium") or {}).get("name"),
            (m.get("referee") or {}).get("name"),
            (m.get("competition_stage") or {}).get("name"),
        ),
    )

conn.commit()

###############################################################
# Players + Lineups
###############################################################

cur.execute("""
SELECT match_id,raw_json
FROM bronze.raw_lineups;
""")

for row in cur.fetchall():

    match_id = row["match_id"]

    for team in row["raw_json"]:

        team_id = team["team_id"]

        for p in team["lineup"]:

            cur.execute(
                """
                INSERT INTO silver.players(
                    player_id,
                    player_name,
                    nickname,
                    team_id
                )
                VALUES(%s,%s,%s,%s)
                ON CONFLICT(player_id)
                DO UPDATE SET
                    player_name=EXCLUDED.player_name,
                    nickname=EXCLUDED.nickname,
                    team_id=EXCLUDED.team_id;
                """,
                (
                    p["player_id"],
                    p["player_name"],
                    p.get("player_nickname"),
                    team_id,
                ),
            )

            cur.execute(
                """
                INSERT INTO silver.lineups(
                    match_id,
                    team_id,
                    player_id,
                    jersey_number,
                    positions,
                    cards
                )
                VALUES(%s,%s,%s,%s,%s,%s)
                ON CONFLICT(match_id,player_id)
                DO NOTHING;
                """,
                (
                    match_id,
                    team_id,
                    p["player_id"],
                    p.get("jersey_number"),
                    psycopg2.extras.Json(p.get("positions", [])),
                    psycopg2.extras.Json(p.get("cards", [])),
                ),
            )

conn.commit()

###############################################################
# Events
###############################################################

TOP_LEVEL = {
    "id","index","period","timestamp","minute","second",
    "type","possession","possession_team","play_pattern",
    "team","player","position","location","duration",
    "under_pressure","out","related_events",
    "counterpress","off_camera"
}

cur.execute("""
SELECT match_id,raw_json
FROM bronze.raw_events;
""")

for row in cur.fetchall():

    match_id = row["match_id"]

    for e in row["raw_json"]:

        loc = e.get("location") or [None, None]

        detail = {
            k: v
            for k, v in e.items()
            if k not in TOP_LEVEL
        }

        cur.execute(
            """
            INSERT INTO silver.events(
                event_id,
                match_id,
                index,
                period,
                minute,
                second,
                timestamp_text,
                event_type,
                possession,
                possession_team_id,
                play_pattern,
                team_id,
                player_id,
                position_name,
                location_x,
                location_y,
                duration,
                under_pressure,
                out_of_play,
                detail,
                related_events
            )
            VALUES(
                %s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s
            )
            ON CONFLICT(event_id)
            DO NOTHING;
            """,
            (
                e.get("id"),
                match_id,
                e.get("index"),
                e.get("period"),
                e.get("minute"),
                e.get("second"),
                e.get("timestamp"),
                (e.get("type") or {}).get("name"),
                e.get("possession"),
                (e.get("possession_team") or {}).get("id"),
                (e.get("play_pattern") or {}).get("name"),
                (e.get("team") or {}).get("id"),
                (e.get("player") or {}).get("id"),
                (e.get("position") or {}).get("name"),
                loc[0],
                loc[1],
                e.get("duration"),
                bool(e.get("under_pressure")),
                bool(e.get("out")),
                psycopg2.extras.Json(detail),
                psycopg2.extras.Json(e.get("related_events", [])),
            ),
        )

conn.commit()

cur.close()
conn.close()

print("✅ Bronze → Silver completed.")