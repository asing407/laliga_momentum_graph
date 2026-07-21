from fastapi import APIRouter
from psycopg2.extras import RealDictCursor

from database import get_connection

router = APIRouter(tags=["Match Momentum"])


@router.get("/match-momentum/{match_id}")
def get_match_momentum(match_id: int):

    with get_connection() as conn:
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute(
            """
            SELECT
                match_id,
                minute,
                home_team_id,
                away_team_id,
                home_momentum,
                away_momentum,
                momentum_score
            FROM gold.match_momentum
            WHERE match_id = %s
            ORDER BY minute;
            """,
            (match_id,),
        )

        rows = cur.fetchall()

        cur.close()

    return rows