from fastapi import APIRouter
from psycopg2.extras import RealDictCursor
from database import get_connection

router = APIRouter(tags=["Matches"])


@router.get("/matches")
def matches():

    with get_connection() as conn:
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute("""
            SELECT
                m.match_id,
                m.match_date AS date,
                m.home_team_id,
                m.away_team_id,
                ht.team_name AS home_team,
                at.team_name AS away_team,
                m.home_score,
                m.away_score
            FROM silver.matches m
            JOIN silver.teams ht
                ON m.home_team_id = ht.team_id
            JOIN silver.teams at
                ON m.away_team_id = at.team_id
            ORDER BY m.match_date;
        """)

        rows = cur.fetchall()

        cur.close()

    return rows


@router.get("/match/{match_id}")
def match(match_id: int):

    with get_connection() as conn:
        cur = conn.cursor(cursor_factory=RealDictCursor)

        print("MATCH ROUTER HIT")
        cur.execute(
            """
            SELECT

                m.match_id,
                m.match_date AS date,

                m.home_team_id,
                m.away_team_id,

                ht.team_name AS home_team,
                at.team_name AS away_team,

                m.home_score,
                m.away_score,

                gs.home_possession,
                gs.away_possession,

                gs.home_shots,
                gs.away_shots,

                gs.home_shots_on_target,
                gs.away_shots_on_target,

                gs.home_yellow_cards,
                gs.away_yellow_cards,

                gs.home_red_cards,
                gs.away_red_cards

            FROM silver.matches m

            JOIN silver.teams ht
            ON m.home_team_id = ht.team_id

            JOIN silver.teams at
            ON m.away_team_id = at.team_id

            LEFT JOIN gold.match_statistics gs
            ON m.match_id = gs.match_id

            WHERE m.match_id = %s;
            """,
            (match_id,),
        )

        row = cur.fetchone()

        cur.close()

    return row

@router.get("/team-matches/{team_id}")
def team_matches(team_id: int):

    with get_connection() as conn:
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute(
            """
            SELECT
                m.match_id,
                m.match_date AS date,

                ht.team_name AS home_team,
                at.team_name AS away_team,

                m.home_score,
                m.away_score

            FROM silver.matches m

            JOIN silver.teams ht
            ON m.home_team_id = ht.team_id

            JOIN silver.teams at
            ON m.away_team_id = at.team_id

            WHERE
                m.home_team_id = %s
                OR
                m.away_team_id = %s

            ORDER BY m.match_date;
            """,
            (team_id, team_id),
        )

        rows = cur.fetchall()

        cur.close()

    return rows