from fastapi import APIRouter
from psycopg2.extras import RealDictCursor

from database import get_connection

router = APIRouter(tags=["Momentum"])


@router.get("/momentum")
def momentum():

    with get_connection() as conn:
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute("""

        SELECT

            tm.team_id,
            t.team_name AS team,
            ROUND(
                AVG(tm.momentum_score)::numeric,
                2
            ) AS momentum

        FROM gold.team_momentum tm

        JOIN silver.teams t
        ON tm.team_id = t.team_id

        GROUP BY

            tm.team_id,
            t.team_name

        ORDER BY momentum DESC;

        """)

        rows = cur.fetchall()

        cur.close()

    return rows