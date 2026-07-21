from fastapi import APIRouter
from psycopg2.extras import RealDictCursor

from database import get_connection

router = APIRouter(tags=["Timeline"])


@router.get("/events/{match_id}")
def match_events(match_id: int):

    with get_connection() as conn:
        cur = conn.cursor(cursor_factory=RealDictCursor)

        print("EVENT ROUTER HIT")

        cur.execute("""

            SELECT
                minute,
                event_type,
                team_id,
                detail

            FROM silver.events

            WHERE match_id = %s

            AND (

                (
                    event_type = 'Shot'
                    AND detail->'shot'->'outcome'->>'name' = 'Goal'
                )

                OR

                (
                    event_type = 'Bad Behaviour'
                    AND detail->'bad_behaviour'->'card'->>'name'
                    IN ('Yellow Card', 'Red Card')
                )

                OR

                event_type = 'Substitution'

            )

            ORDER BY minute;

        """, (match_id,))

        rows = cur.fetchall()
        print(rows)

        cur.close()

    return rows