-- Create Medallion Schemas

CREATE SCHEMA IF NOT EXISTS bronze;
CREATE SCHEMA IF NOT EXISTS silver;
CREATE SCHEMA IF NOT EXISTS gold;

CREATE TABLE IF NOT EXISTS bronze.raw_matches (
    match_id INTEGER PRIMARY KEY,
    competition_id INTEGER,
    season_id INTEGER,
    source_system TEXT DEFAULT 'statsbomb',
    raw_json JSONB NOT NULL,
    ingested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bronze.raw_lineups (
    match_id INTEGER PRIMARY KEY,
    raw_json JSONB NOT NULL,
    ingested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bronze.raw_events (
    match_id INTEGER PRIMARY KEY,
    raw_json JSONB NOT NULL,
    ingested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- SILVER SCHEMA
-- =====================================================

-- -----------------------------------------------------
-- Teams
-- -----------------------------------------------------

CREATE TABLE IF NOT EXISTS silver.teams (
    team_id INTEGER PRIMARY KEY,
    team_name TEXT NOT NULL,
    loaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------
-- Players
-- -----------------------------------------------------

CREATE TABLE IF NOT EXISTS silver.players (
    player_id INTEGER PRIMARY KEY,
    player_name TEXT NOT NULL,
    nickname TEXT,
    team_id INTEGER,
    loaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------
-- Matches
-- -----------------------------------------------------

CREATE TABLE IF NOT EXISTS silver.matches (

    match_id BIGINT PRIMARY KEY,

    competition_id INTEGER,
    season_id INTEGER,

    match_date DATE,
    kick_off TIME,

    match_week INTEGER,

    home_team_id INTEGER,
    away_team_id INTEGER,

    home_score INTEGER,
    away_score INTEGER,

    stadium_name TEXT,
    referee_name TEXT,
    competition_stage TEXT,

    raw_json JSONB,

    loaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------
-- Lineups
-- -----------------------------------------------------

CREATE TABLE IF NOT EXISTS silver.lineups (

    match_id BIGINT,
    team_id INTEGER,
    player_id INTEGER,

    jersey_number INTEGER,

    positions JSONB,
    cards JSONB,

    loaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (match_id, player_id)
);

-- -----------------------------------------------------
-- Events
-- -----------------------------------------------------

CREATE TABLE IF NOT EXISTS silver.events (

    event_id UUID PRIMARY KEY,

    match_id BIGINT,

    index INTEGER,
    period INTEGER,

    minute INTEGER,
    second INTEGER,

    timestamp_text TEXT,

    event_type TEXT,

    possession INTEGER,
    possession_team_id INTEGER,

    play_pattern TEXT,

    team_id INTEGER,
    player_id INTEGER,

    position_name TEXT,

    location_x DOUBLE PRECISION,
    location_y DOUBLE PRECISION,

    duration DOUBLE PRECISION,

    under_pressure BOOLEAN,
    out_of_play BOOLEAN,

    detail JSONB,
    related_events JSONB,
    raw_json JSONB,

    loaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- -----------------------------------------------------
-- Match Momentum (Gold)
-- -----------------------------------------------------

CREATE TABLE IF NOT EXISTS gold.match_momentum (

    match_id BIGINT,

    minute INTEGER,

    home_team_id INTEGER,
    away_team_id INTEGER,

    home_momentum NUMERIC(10,2),
    away_momentum NUMERIC(10,2),

    momentum_score NUMERIC(10,2),

    PRIMARY KEY(match_id, minute)
);


-- -----------------------------------------------------
-- Match Statistics (Gold)
-- -----------------------------------------------------
CREATE TABLE gold.match_statistics (
    match_id BIGINT PRIMARY KEY,

    home_possession NUMERIC(5,2),
    away_possession NUMERIC(5,2),

    home_shots INTEGER,
    away_shots INTEGER,

    home_shots_on_target INTEGER,
    away_shots_on_target INTEGER,
    
);

-- -----------------------------------------------------
-- Match Event Timeline (Gold)
-- -----------------------------------------------------
CREATE TABLE gold.event_timeline (
    id SERIAL PRIMARY KEY,
    match_id BIGINT,
    minute INTEGER,
    team_id INTEGER,
    event_type VARCHAR(50),
    player_name TEXT,
    detail TEXT
);