import os
import psycopg2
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

###############################################################
# MATCH MOMENTUM
###############################################################

def build_match_momentum(conn):

    cur = conn.cursor()

    cur.execute("""

    INSERT INTO gold.match_momentum(

        match_id,
        minute,
        home_team_id,
        away_team_id,
        home_momentum,
        away_momentum,
        momentum_score

    )

    WITH event_values AS (

        SELECT

            e.match_id,
            e.minute,
            e.team_id,

            CASE

                WHEN e.event_type='Shot'
                    THEN COALESCE(
                        (e.detail->'shot'->>'statsbomb_xg')::DOUBLE PRECISION,
                        0.10
                    )

                WHEN e.event_type='Goal'
                    THEN 1.50

                WHEN e.event_type='Pressure'
                    THEN 0.12

                WHEN e.event_type='Pass'
                    THEN 0.02

                WHEN e.event_type='Carry'
                    THEN 0.03

                WHEN e.event_type='Dribble'
                    THEN 0.08

                WHEN e.event_type='Ball Recovery'
                    THEN 0.05

                WHEN e.event_type='Interception'
                    THEN 0.05

                ELSE 0

            END AS value

        FROM silver.events e

        WHERE e.team_id IS NOT NULL

    ),

    minute_scores AS (

        SELECT

            match_id,
            minute,
            team_id,
            SUM(value) AS score

        FROM event_values

        GROUP BY
            match_id,
            minute,
            team_id

    )

    SELECT

        m.match_id,

        gs.minute,

        m.home_team_id,

        m.away_team_id,

        COALESCE(home.score,0) AS home_momentum,

        COALESCE(away.score,0) AS away_momentum,

        ROUND(
            CAST(
                COALESCE(home.score,0) - COALESCE(away.score,0) AS NUMERIC
            ),
            2
        ) AS momentum_score

    FROM silver.matches m

    CROSS JOIN generate_series(0,95) gs(minute)

    LEFT JOIN minute_scores home
        ON home.match_id = m.match_id
        AND home.minute = gs.minute
        AND home.team_id = m.home_team_id

    LEFT JOIN minute_scores away
        ON away.match_id = m.match_id
        AND away.minute = gs.minute
        AND away.team_id = m.away_team_id

    ORDER BY
        m.match_id,
        gs.minute;

    """)

    conn.commit()

conn = get_connection()
cur = conn.cursor()

print("Connected to PostgreSQL.")

###############################################################
# Clean Gold Tables
###############################################################

cur.execute("""
TRUNCATE TABLE
    gold.team_match_stats,
    gold.team_form,
    gold.team_momentum,
    gold.match_momentum,
    gold.league_table,
    gold.match_statistics,
    gold.event_timeline;
            
""")

conn.commit()

print("Gold tables truncated.")

###############################################################
# TEAM MATCH STATS
###############################################################

print("Building team_match_stats...")

cur.execute("""

INSERT INTO gold.team_match_stats (

    match_id,
    team_id,

    goals,
    shots,
    shots_on_target,

    xg,

    passes,
    completed_passes,
    pass_accuracy,

    possession_count,

    fouls,
    yellow_cards,
    red_cards,

    pressures,
    carries,
    recoveries,
    interceptions,
    clearances,
    dribbles

)

SELECT

    e.match_id,

    e.team_id,

    -------------------------------------------------------
    -- Goals
    -------------------------------------------------------

    SUM(
        CASE
            WHEN e.event_type='Shot'
             AND e.detail->'shot'->'outcome'->>'name'='Goal'
            THEN 1
            ELSE 0
        END
    ) AS goals,

    -------------------------------------------------------
    -- Shots
    -------------------------------------------------------

    SUM(
        CASE
            WHEN e.event_type='Shot'
            THEN 1
            ELSE 0
        END
    ) AS shots,

    -------------------------------------------------------
    -- Shots on Target
    -------------------------------------------------------

    SUM(
        CASE
            WHEN e.event_type='Shot'
             AND (
                e.detail->'shot'->'outcome'->>'name'='Goal'
                OR
                e.detail->'shot'->'outcome'->>'name'='Saved'
             )
            THEN 1
            ELSE 0
        END
    ) AS shots_on_target,

    -------------------------------------------------------
    -- xG
    -------------------------------------------------------

    COALESCE(

        SUM(

            CASE

                WHEN e.event_type='Shot'

                THEN
                    (e.detail->'shot'->>'statsbomb_xg')::DOUBLE PRECISION

                ELSE 0

            END

        ),

        0

    ) AS xg,

    -------------------------------------------------------
    -- Passes
    -------------------------------------------------------

    SUM(

        CASE

            WHEN e.event_type='Pass'

            THEN 1

            ELSE 0

        END

    ) AS passes,

    -------------------------------------------------------
    -- Completed Passes
    -------------------------------------------------------

    SUM(

        CASE

            WHEN e.event_type='Pass'

             AND e.detail->'pass'->'outcome' IS NULL

            THEN 1

            ELSE 0

        END

    ) AS completed_passes,

    -------------------------------------------------------
    -- Pass Accuracy
    -------------------------------------------------------

    CASE

        WHEN SUM(
            CASE
                WHEN e.event_type='Pass'
                THEN 1
                ELSE 0
            END
        ) = 0

        THEN 0

        ELSE

            ROUND(

                (
                    SUM(
                        CASE
                            WHEN e.event_type='Pass'
                             AND e.detail->'pass'->'outcome' IS NULL
                            THEN 1
                            ELSE 0
                        END
                    )::numeric

                    /

                    SUM(
                        CASE
                            WHEN e.event_type='Pass'
                            THEN 1
                            ELSE 0
                        END
                    )

                ) * 100,

                2

            )

    END,

    -------------------------------------------------------
    -- Possessions
    -------------------------------------------------------

    COUNT(DISTINCT e.possession),

    -------------------------------------------------------
    -- Fouls
    -------------------------------------------------------

    SUM(

        CASE

            WHEN e.event_type='Foul Committed'

            THEN 1

            ELSE 0

        END

    ),

    -------------------------------------------------------
    -- Yellow Cards
    -------------------------------------------------------

    SUM(

        CASE

            WHEN e.event_type='Bad Behaviour'
             AND e.detail->'bad_behaviour'->'card'->>'name'
                    = 'Yellow Card'

            THEN 1

            ELSE 0

        END

    ),

    -------------------------------------------------------
    -- Red Cards
    -------------------------------------------------------

    SUM(

        CASE

            WHEN e.event_type='Bad Behaviour'
             AND e.detail->'bad_behaviour'->'card'->>'name'
                IN ('Red Card','Second Yellow')

            THEN 1

            ELSE 0

        END

    ),

    -------------------------------------------------------
    -- Pressures
    -------------------------------------------------------

    SUM(CASE WHEN e.event_type='Pressure' THEN 1 ELSE 0 END),

    -------------------------------------------------------
    -- Carries
    -------------------------------------------------------

    SUM(CASE WHEN e.event_type='Carry' THEN 1 ELSE 0 END),

    -------------------------------------------------------
    -- Recoveries
    -------------------------------------------------------

    SUM(CASE WHEN e.event_type='Ball Recovery' THEN 1 ELSE 0 END),

    -------------------------------------------------------
    -- Interceptions
    -------------------------------------------------------

    SUM(CASE WHEN e.event_type='Interception' THEN 1 ELSE 0 END),

    -------------------------------------------------------
    -- Clearances
    -------------------------------------------------------

    SUM(CASE WHEN e.event_type='Clearance' THEN 1 ELSE 0 END),

    -------------------------------------------------------
    -- Dribbles
    -------------------------------------------------------

    SUM(CASE WHEN e.event_type='Dribble' THEN 1 ELSE 0 END)

FROM silver.events e

WHERE e.team_id IS NOT NULL

GROUP BY

    e.match_id,
    e.team_id

ORDER BY

    e.match_id,
    e.team_id;

""")

conn.commit()

print("team_match_stats completed.")

###############################################################
# LEAGUE TABLE
###############################################################

print("Building league_table...")

cur.execute("""

INSERT INTO gold.league_table(

    team_id,
    played,
    wins,
    draws,
    losses,
    goals_for,
    goals_against,
    goal_difference,
    points

)

WITH match_results AS (

    SELECT

        m.match_id,

        m.home_team_id AS team_id,

        m.home_score AS goals_for,

        m.away_score AS goals_against,

        CASE
            WHEN m.home_score > m.away_score THEN 3
            WHEN m.home_score = m.away_score THEN 1
            ELSE 0
        END AS points

    FROM silver.matches m

    UNION ALL

    SELECT

        m.match_id,

        m.away_team_id,

        m.away_score,

        m.home_score,

        CASE
            WHEN m.away_score > m.home_score THEN 3
            WHEN m.away_score = m.home_score THEN 1
            ELSE 0
        END

    FROM silver.matches m

)

SELECT

    team_id,

    COUNT(*) AS played,

    SUM(CASE WHEN points=3 THEN 1 ELSE 0 END),

    SUM(CASE WHEN points=1 THEN 1 ELSE 0 END),

    SUM(CASE WHEN points=0 THEN 1 ELSE 0 END),

    SUM(goals_for),

    SUM(goals_against),

    SUM(goals_for-goals_against),

    SUM(points)

FROM match_results

GROUP BY team_id

ORDER BY

    SUM(points) DESC,
    SUM(goals_for-goals_against) DESC,
    SUM(goals_for) DESC;

""")

conn.commit()

print("league_table completed.")

###############################################################
# TEAM FORM
###############################################################

print("Building team_form...")

cur.execute("""

INSERT INTO gold.team_form(

    match_id,
    team_id,

    points_last5,
    wins_last5,
    draws_last5,
    losses_last5,

    goals_for_last5,
    goals_against_last5,
    goal_difference_last5

)

WITH results AS (

SELECT

    m.match_id,

    m.match_date,

    m.home_team_id AS team_id,

    m.home_score AS goals_for,

    m.away_score AS goals_against,

    CASE

        WHEN m.home_score > m.away_score THEN 3
        WHEN m.home_score = m.away_score THEN 1
        ELSE 0

    END AS points,

    CASE WHEN m.home_score > m.away_score THEN 1 ELSE 0 END AS win,

    CASE WHEN m.home_score = m.away_score THEN 1 ELSE 0 END AS draw,

    CASE WHEN m.home_score < m.away_score THEN 1 ELSE 0 END AS loss

FROM silver.matches m

UNION ALL

SELECT

    m.match_id,

    m.match_date,

    m.away_team_id,

    m.away_score,

    m.home_score,

    CASE

        WHEN m.away_score > m.home_score THEN 3
        WHEN m.away_score = m.home_score THEN 1
        ELSE 0

    END,

    CASE WHEN m.away_score > m.home_score THEN 1 ELSE 0 END,

    CASE WHEN m.away_score = m.home_score THEN 1 ELSE 0 END,

    CASE WHEN m.away_score < m.home_score THEN 1 ELSE 0 END

FROM silver.matches m

)

SELECT

    match_id,

    team_id,

    SUM(points) OVER(

        PARTITION BY team_id

        ORDER BY match_date

        ROWS BETWEEN 4 PRECEDING AND CURRENT ROW

    ),

    SUM(win) OVER(

        PARTITION BY team_id

        ORDER BY match_date

        ROWS BETWEEN 4 PRECEDING AND CURRENT ROW

    ),

    SUM(draw) OVER(

        PARTITION BY team_id

        ORDER BY match_date

        ROWS BETWEEN 4 PRECEDING AND CURRENT ROW

    ),

    SUM(loss) OVER(

        PARTITION BY team_id

        ORDER BY match_date

        ROWS BETWEEN 4 PRECEDING AND CURRENT ROW

    ),

    SUM(goals_for) OVER(

        PARTITION BY team_id

        ORDER BY match_date

        ROWS BETWEEN 4 PRECEDING AND CURRENT ROW

    ),

    SUM(goals_against) OVER(

        PARTITION BY team_id

        ORDER BY match_date

        ROWS BETWEEN 4 PRECEDING AND CURRENT ROW

    ),

    SUM(goals_for-goals_against) OVER(

        PARTITION BY team_id

        ORDER BY match_date

        ROWS BETWEEN 4 PRECEDING AND CURRENT ROW

    )

FROM results

ORDER BY

    team_id,
    match_date;

""")

conn.commit()

print("team_form completed.")

###############################################################
# TEAM MOMENTUM
###############################################################

print("Building team_momentum...")

cur.execute("""

INSERT INTO gold.team_momentum(

    match_id,
    team_id,
    momentum_score

)

SELECT

    tf.match_id,

    tf.team_id,

    ROUND(

        (

            (
                tf.points_last5::DOUBLE PRECISION / 15.0
            ) * 40

            +

            (
                (tf.goal_difference_last5 + 10)::DOUBLE PRECISION
                / 20
            ) * 25

            +

            (
                COALESCE(tms.xg,0) / 4.0
            ) * 15

            +

            (
                CASE

                    WHEN tms.shots = 0 THEN 0

                    ELSE
                        tms.shots_on_target::DOUBLE PRECISION
                        /
                        tms.shots

                END

            ) * 10

            +

            (
                tms.pass_accuracy / 100.0
            ) * 10

        )::numeric,

        2

    ) AS momentum_score

FROM gold.team_form tf

JOIN gold.team_match_stats tms

ON tf.match_id = tms.match_id
AND tf.team_id = tms.team_id

ORDER BY

    tf.match_id,
    tf.team_id;

""")

conn.commit()

print("team_momentum completed.")

print("Building match_momentum...")
build_match_momentum(conn)
print("match_momentum completed.")

###############################################################
# MATCH STATISTICS
###############################################################

print("Building match_statistics...")

cur.execute("""

INSERT INTO gold.match_statistics (

    match_id,
    home_team_id,
    away_team_id,

    home_possession,
    away_possession,

    home_shots,
    away_shots,

    home_shots_on_target,
    away_shots_on_target,

    home_yellow_cards,
    away_yellow_cards,

    home_red_cards,
    away_red_cards

)

SELECT

m.match_id,

m.home_team_id,
m.away_team_id,

ROUND(
100.0 * COUNT(*) FILTER(
WHERE e.possession_team_id = m.home_team_id
) / NULLIF(COUNT(*) FILTER(
WHERE e.possession_team_id IS NOT NULL
),0),2
) AS home_possession,

ROUND(
100.0 * COUNT(*) FILTER(
WHERE e.possession_team_id = m.away_team_id
) / NULLIF(COUNT(*) FILTER(
WHERE e.possession_team_id IS NOT NULL
),0),2
) AS away_possession,


COUNT(*) FILTER(
WHERE e.team_id = m.home_team_id
AND e.event_type='Shot'
) AS home_shots,

COUNT(*) FILTER(
WHERE e.team_id = m.away_team_id
AND e.event_type='Shot'
) AS away_shots,


COUNT(*) FILTER(
WHERE e.team_id = m.home_team_id
AND e.event_type='Bad Behaviour'
AND detail::text ILIKE '%Yellow%'
) AS home_yellow_cards,

COUNT(*) FILTER(
WHERE e.team_id = m.away_team_id
AND e.event_type='Bad Behaviour'
AND detail::text ILIKE '%Yellow%'
) AS away_yellow_cards,


COUNT(*) FILTER(
WHERE e.team_id = m.home_team_id
AND e.event_type='Bad Behaviour'
AND detail::text ILIKE '%Red%'
) AS home_red_cards,

COUNT(*) FILTER(
WHERE e.team_id = m.away_team_id
AND e.event_type='Bad Behaviour'
AND detail::text ILIKE '%Red%'
) AS away_red_cards


FROM silver.matches m
LEFT JOIN silver.events e
ON m.match_id = e.match_id

GROUP BY

m.match_id,
m.home_team_id,
m.away_team_id

""")

conn.commit()

print("match_statistics completed.")

###############################################################
# EVENT TIMELINE
###############################################################

print("Building event_timeline...")

cur.execute("""

INSERT INTO gold.event_timeline(

    match_id,
    minute,
    team_id,
    event_type,
    detail

)

SELECT

    match_id,
    minute,
    team_id,
    event_type,

    CASE

    WHEN event_type='Shot'
    AND detail->'shot'->'outcome'->>'name'='Goal'
    THEN 'Goal'

    WHEN event_type='Shot'
    THEN 'Shot'

    ELSE event_type

    END

FROM silver.events

WHERE

    event_type IN(

        'Shot',
        'Pass',
        'Goal',
        'Foul Committed',
        'Pressure',
        'Dribble',
        'Interception',
        'Ball Recovery',
        'Clearance'

    )

ORDER BY

    match_id,
    minute;

""")

conn.commit()

print("event_timeline completed.")

###############################################################
# VERIFY COUNTS
###############################################################

print("\nVerification\n")

tables = [

    "team_match_stats",
    "team_form",
    "team_momentum",
    "match_momentum",
    "league_table",
    "match_statistics",
    "event_timeline"


]

for table in tables:

    cur.execute(f"SELECT COUNT(*) FROM gold.{table};")

    count = cur.fetchone()[0]

    print(f"{table:<20} {count}")

###############################################################
# CLOSE CONNECTION
###############################################################

cur.close()
conn.close()

print("\nGold layer successfully created.")
print("Pipeline complete.")