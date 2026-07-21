from fastapi import APIRouter
from psycopg2.extras import RealDictCursor

from database import get_connection

router = APIRouter(tags=["League"])


@router.get("/league-table")
def league_table():

    with get_connection() as conn:
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute("""
            SELECT

                ROW_NUMBER() OVER(
                    ORDER BY
                        g.points DESC,
                        g.goal_difference DESC,
                        g.goals_for DESC
                ) AS position,

                g.team_id,

                t.team_name AS team,

                g.played,
                g.wins,
                g.draws,
                g.losses,
                g.goals_for,
                g.goals_against,
                g.goal_difference,
                g.points,

                0 AS momentum

            FROM gold.league_table g

            JOIN silver.teams t
            ON g.team_id = t.team_id

            ORDER BY
                g.points DESC,
                g.goal_difference DESC,
                g.goals_for DESC;
        """)

        rows = cur.fetchall()

        cur.close()

    return rows