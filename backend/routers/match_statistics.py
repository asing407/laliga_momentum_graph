from fastapi import APIRouter
from psycopg2.extras import RealDictCursor

from database import get_connection

router = APIRouter(tags=["Match Statistics"])


@router.get("/match-statistics/{match_id}")
def match_statistics(match_id: int):

    with get_connection() as conn:
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute(
            """
            SELECT *
            FROM gold.match_statistics
            WHERE match_id = %s;
            """,
            (match_id,),
        )

        row = cur.fetchone()

        cur.close()

    return row