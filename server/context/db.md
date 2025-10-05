-- Main tournament configuration
Tournament {
  id: UUID/INT PRIMARY KEY
  name: STRING
  game/sport: STRING
  tournament_type: ENUM (SINGLE_STAGE, MULTI_STAGE)
  status: ENUM (DRAFT, REGISTRATION, ACTIVE, COMPLETED, CANCELLED)
  start_date: TIMESTAMP
  end_date: TIMESTAMP
  max_participants: INT (nullable)
  settings: JSON (for format-specific config)
  created_at: TIMESTAMP
  updated_at: TIMESTAMP
}

-- For multi-stage tournaments (e.g., group stage → finals)
TournamentStage {
  id: UUID/INT PRIMARY KEY
  tournament_id: FK → Tournament
  stage_order: INT (1 for first stage, 2 for second, etc.)
  stage_name: STRING ("Group Stage", "Finals", etc.)
  format_type: ENUM (SINGLE_ELIM, DOUBLE_ELIM, ROUND_ROBIN, SWISS, 
                     FREE_FOR_ALL, LEADERBOARD, TIME_TRIAL, 
                     SINGLE_RACE, GRAND_PRIX)
  advancement_rule: JSON {
    type: "TOP_N" | "TOP_N_PER_GROUP" | "POINTS_THRESHOLD"
    value: INT
    groups_count: INT (for group stages)
  }
  status: ENUM (PENDING, ACTIVE, COMPLETED)
  settings: JSON (format-specific settings)
}

-- Groups within a stage (for group stage formats)
StageGroup {
  id: UUID/INT PRIMARY KEY
  stage_id: FK → TournamentStage
  group_name: STRING ("Group A", "Group B", etc.)
  group_order: INT
}

-- Participant registration
TournamentParticipant {
  id: UUID/INT PRIMARY KEY
  tournament_id: FK → Tournament
  participant_id: FK → User/Team
  participant_type: ENUM (INDIVIDUAL, TEAM)
  registration_date: TIMESTAMP
  seed: INT (nullable, for seeding)
  status: ENUM (REGISTERED, CHECKED_IN, ACTIVE, ELIMINATED, WITHDRAWN)
}

-- Assignment to groups/brackets
StageParticipant {
  id: UUID/INT PRIMARY KEY
  stage_id: FK → TournamentStage
  group_id: FK → StageGroup (nullable)
  tournament_participant_id: FK → TournamentParticipant
  current_bracket: ENUM (WINNERS, LOSERS, ELIMINATED) -- for double elim
  is_eliminated: BOOLEAN
  elimination_round: INT (nullable)
}

-- Individual matches/games
Match {
  id: UUID/INT PRIMARY KEY
  stage_id: FK → TournamentStage
  group_id: FK → StageGroup (nullable)
  match_type: ENUM (STANDARD, WINNERS_FINAL, LOSERS_FINAL, GRAND_FINAL, etc.)
  round_number: INT
  match_number: INT (within round)
  scheduled_time: TIMESTAMP (nullable)
  status: ENUM (SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED)
  
  -- For bracket tournaments (single/double elim)
  next_match_winner: FK → Match (nullable)
  next_match_loser: FK → Match (nullable, for double elim)
  
  -- For Swiss/Round Robin
  pairing_method: STRING (nullable)
  
  settings: JSON (best of X, map/track selection, etc.)
  completed_at: TIMESTAMP
}

-- Match participants (flexible for 1v1, FFA, races, etc.)
MatchParticipant {
  id: UUID/INT PRIMARY KEY
  match_id: FK → Match
  stage_participant_id: FK → StageParticipant
  slot_position: INT (for bracket positioning)
  
  -- Results (flexible based on format)
  placement: INT (1st, 2nd, 3rd, etc.)
  score: DECIMAL (nullable - points, kills, etc.)
  time: DECIMAL (nullable - for time trials)
  result: ENUM (WIN, LOSS, DRAW, DNF, DQ) (nullable)
  
  points_earned: DECIMAL (for leaderboard/grand prix scoring)
  stats: JSON (format-specific stats)
}

-- Overall standings per stage
StageStanding {
  id: UUID/INT PRIMARY KEY
  stage_id: FK → TournamentStage
  group_id: FK → StageGroup (nullable)
  stage_participant_id: FK → StageParticipant
  
  rank: INT
  matches_played: INT
  wins: INT
  losses: INT
  draws: INT
  
  -- For different formats
  total_points: DECIMAL (Swiss, Leaderboard, Grand Prix)
  buchholz_score: DECIMAL (nullable, for Swiss tiebreaks)
  game_win_percentage: DECIMAL
  best_time: DECIMAL (nullable, for Time Trial)
  
  is_advancing: BOOLEAN
  updated_at: TIMESTAMP
}