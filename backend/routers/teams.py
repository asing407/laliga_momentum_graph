from fastapi import APIRouter
from psycopg2.extras import RealDictCursor

from database import get_connection

router = APIRouter(tags=["Teams"])


@router.get("/teams")
def teams():

    with get_connection() as conn:
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute("""
            SELECT
                team_id,
                team_name AS name
            FROM silver.teams
            ORDER BY team_name;
        """)

        rows = cur.fetchall()

        cur.close()

    return rows


@router.get("/team/{team_id}")
def team(team_id: int):

    with get_connection() as conn:
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute("""
            WITH ranked_teams AS (
                SELECT
                    team_id,
                    wins,
                    draws,
                    losses,
                    goals_for,
                    RANK() OVER (
                        ORDER BY
                            (wins * 3 + draws) DESC,
                            goals_for DESC
                    ) AS position
                FROM gold.league_table
            )

            SELECT
                t.team_id,
                t.team_name AS name,
                r.position,
                r.wins,
                r.draws,
                r.losses,
                r.goals_for AS goals,
                ROUND(AVG(tm.momentum_score)::numeric, 2) AS momentum

            FROM silver.teams t

            JOIN ranked_teams r
            ON t.team_id = r.team_id

            LEFT JOIN gold.team_momentum tm
            ON t.team_id = tm.team_id

            WHERE t.team_id = %s

            GROUP BY
                t.team_id,
                t.team_name,
                r.position,
                r.wins,
                r.draws,
                r.losses,
                r.goals_for;
        """, (team_id,))

        row = cur.fetchone()

        cur.close()

    return row