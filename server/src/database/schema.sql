-- TCG Tournament Database Schema
-- Based on db.md specification

-- ============================================================================
-- PARTICIPANTS
-- ============================================================================

-- Participants table (players or teams)
CREATE TABLE IF NOT EXISTS participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('INDIVIDUAL', 'TEAM')),
    email VARCHAR(255),
    skill_rating INTEGER,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_participants_type ON participants(type);
CREATE INDEX idx_participants_name ON participants(name);

-- ============================================================================
-- TOURNAMENTS
-- ============================================================================

-- Main tournaments table
CREATE TABLE IF NOT EXISTS tournaments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    game VARCHAR(255),
    tournament_type VARCHAR(50) NOT NULL CHECK (tournament_type IN ('SINGLE_STAGE', 'MULTI_STAGE')),
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'REGISTRATION', 'ACTIVE', 'COMPLETED', 'CANCELLED')),
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    max_participants INTEGER,
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tournaments_status ON tournaments(status);
CREATE INDEX idx_tournaments_game ON tournaments(game);
CREATE INDEX idx_tournaments_start_date ON tournaments(start_date);

-- Tournament participants (registration)
CREATE TABLE IF NOT EXISTS tournament_participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tournament_id UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
    participant_type VARCHAR(50) NOT NULL CHECK (participant_type IN ('INDIVIDUAL', 'TEAM')),
    registration_date TIMESTAMPTZ DEFAULT NOW(),
    seed INTEGER,
    status VARCHAR(50) NOT NULL DEFAULT 'REGISTERED' CHECK (status IN ('REGISTERED', 'CHECKED_IN', 'ACTIVE', 'ELIMINATED', 'WITHDRAWN')),
    metadata JSONB DEFAULT '{}',
    UNIQUE(tournament_id, participant_id)
);

CREATE INDEX idx_tournament_participants_tournament ON tournament_participants(tournament_id);
CREATE INDEX idx_tournament_participants_participant ON tournament_participants(participant_id);
CREATE INDEX idx_tournament_participants_status ON tournament_participants(status);

-- ============================================================================
-- STAGES
-- ============================================================================

-- Tournament stages
CREATE TABLE IF NOT EXISTS stages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tournament_id UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
    stage_order INTEGER NOT NULL,
    stage_name VARCHAR(255) NOT NULL,
    format_type VARCHAR(50) NOT NULL CHECK (format_type IN (
        'SINGLE_ELIM', 'DOUBLE_ELIM', 'ROUND_ROBIN', 'SWISS',
        'FREE_FOR_ALL', 'LEADERBOARD', 'TIME_TRIAL', 'SINGLE_RACE', 'GRAND_PRIX'
    )),
    advancement_rule JSONB,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACTIVE', 'COMPLETED', 'CANCELLED')),
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(tournament_id, stage_order)
);

CREATE INDEX idx_stages_tournament ON stages(tournament_id);
CREATE INDEX idx_stages_status ON stages(status);

-- Stage participants
CREATE TABLE IF NOT EXISTS stage_participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stage_id UUID NOT NULL REFERENCES stages(id) ON DELETE CASCADE,
    group_id UUID,
    tournament_participant_id UUID NOT NULL REFERENCES tournament_participants(id) ON DELETE CASCADE,
    current_bracket VARCHAR(50) CHECK (current_bracket IN ('WINNERS', 'LOSERS', 'MAIN')),
    is_eliminated BOOLEAN DEFAULT FALSE,
    elimination_round INTEGER,
    metadata JSONB DEFAULT '{}',
    UNIQUE(stage_id, tournament_participant_id)
);

CREATE INDEX idx_stage_participants_stage ON stage_participants(stage_id);
CREATE INDEX idx_stage_participants_group ON stage_participants(group_id);
CREATE INDEX idx_stage_participants_tournament_participant ON stage_participants(tournament_participant_id);

-- ============================================================================
-- MATCHES
-- ============================================================================

-- Matches/Games
CREATE TABLE IF NOT EXISTS matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stage_id UUID NOT NULL REFERENCES stages(id) ON DELETE CASCADE,
    group_id UUID,
    match_type VARCHAR(50) DEFAULT 'STANDARD' CHECK (match_type IN (
        'STANDARD', 'WINNERS_FINAL', 'LOSERS_FINAL', 'GRAND_FINAL',
        'WINNERS_BRACKET', 'LOSERS_BRACKET', 'GROUP_STAGE'
    )),
    round_number INTEGER,
    match_number INTEGER,
    scheduled_time TIMESTAMPTZ,
    status VARCHAR(50) NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    next_match_winner UUID REFERENCES matches(id),
    next_match_loser UUID REFERENCES matches(id),
    pairing_method VARCHAR(50),
    settings JSONB DEFAULT '{}',
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_matches_stage ON matches(stage_id);
CREATE INDEX idx_matches_group ON matches(group_id);
CREATE INDEX idx_matches_status ON matches(status);
CREATE INDEX idx_matches_round ON matches(round_number);

-- Match participants
CREATE TABLE IF NOT EXISTS match_participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    stage_participant_id UUID NOT NULL REFERENCES stage_participants(id) ON DELETE CASCADE,
    slot_position INTEGER NOT NULL,
    placement INTEGER,
    score INTEGER,
    time NUMERIC,
    result VARCHAR(50) CHECK (result IN ('WIN', 'LOSS', 'DRAW', 'FORFEIT', 'DISQUALIFIED')),
    points_earned INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}',
    UNIQUE(match_id, stage_participant_id)
);

CREATE INDEX idx_match_participants_match ON match_participants(match_id);
CREATE INDEX idx_match_participants_stage_participant ON match_participants(stage_participant_id);

-- ============================================================================
-- STANDINGS
-- ============================================================================

-- Standings (leaderboards/rankings)
CREATE TABLE IF NOT EXISTS standings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stage_id UUID NOT NULL REFERENCES stages(id) ON DELETE CASCADE,
    group_id UUID,
    stage_participant_id UUID NOT NULL REFERENCES stage_participants(id) ON DELETE CASCADE,
    rank INTEGER NOT NULL,
    matches_played INTEGER DEFAULT 0,
    wins INTEGER DEFAULT 0,
    losses INTEGER DEFAULT 0,
    draws INTEGER DEFAULT 0,
    total_points INTEGER DEFAULT 0,
    game_win_percentage NUMERIC DEFAULT 0,
    is_advancing BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(stage_id, stage_participant_id)
);

CREATE INDEX idx_standings_stage ON standings(stage_id);
CREATE INDEX idx_standings_group ON standings(group_id);
CREATE INDEX idx_standings_rank ON standings(rank);
CREATE INDEX idx_standings_stage_participant ON standings(stage_participant_id);

-- ============================================================================
-- GROUPS (for Round Robin and Multi-Group formats)
-- ============================================================================

CREATE TABLE IF NOT EXISTS groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stage_id UUID NOT NULL REFERENCES stages(id) ON DELETE CASCADE,
    group_name VARCHAR(255) NOT NULL,
    group_order INTEGER NOT NULL,
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(stage_id, group_order)
);

CREATE INDEX idx_groups_stage ON groups(stage_id);

-- ============================================================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_participants_updated_at BEFORE UPDATE ON participants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tournaments_updated_at BEFORE UPDATE ON tournaments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_stages_updated_at BEFORE UPDATE ON stages
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_matches_updated_at BEFORE UPDATE ON matches
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_standings_updated_at BEFORE UPDATE ON standings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
