/**
 * Mock Data Generator
 *
 * Generates realistic tournament data for testing database logic
 */

const { v4: uuidv4 } = require('uuid');

// Tournament types and formats
const TOURNAMENT_TYPES = ['SINGLE_STAGE', 'MULTI_STAGE'];
const FORMAT_TYPES = [
  'SINGLE_ELIM',
  'DOUBLE_ELIM',
  'ROUND_ROBIN',
  'SWISS',
  'FREE_FOR_ALL',
  'LEADERBOARD',
  'TIME_TRIAL',
  'SINGLE_RACE',
  'GRAND_PRIX'
];

const GAMES = [
  'Pokemon TCG',
  'Magic: The Gathering',
  'Yu-Gi-Oh!',
  'Hearthstone',
  'League of Legends',
  'Counter-Strike',
  'Rocket League',
  'FIFA',
  'Street Fighter',
  'Super Smash Bros'
];

const STATUS_OPTIONS = {
  tournament: ['DRAFT', 'REGISTRATION', 'ACTIVE', 'COMPLETED', 'CANCELLED'],
  participant: ['REGISTERED', 'CHECKED_IN', 'ACTIVE', 'ELIMINATED', 'WITHDRAWN'],
  match: ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']
};

// Name pools for generating participants
const FIRST_NAMES = [
  'Alex', 'Jordan', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Quinn', 'Sage',
  'Blake', 'Avery', 'Cameron', 'Dakota', 'Finley', 'Harper', 'Kai', 'Logan',
  'Max', 'Nova', 'Phoenix', 'River', 'Sawyer', 'Skyler', 'Tyler', 'Winter',
  'Ash', 'Charlie', 'Drew', 'Ellis', 'Gray', 'Hayden', 'Jaden', 'Kendall'
];

const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson',
  'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Thompson', 'White',
  'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker', 'Young', 'Hall'
];

const TEAM_PREFIXES = [
  'Team', 'Clan', 'Guild', 'Squad', 'Gaming', 'Esports', 'Pro', 'Elite',
  'The', 'Dark', 'Fire', 'Storm', 'Thunder', 'Shadow', 'Cyber', 'Digital'
];

const TEAM_SUFFIXES = [
  'Warriors', 'Champions', 'Legends', 'Masters', 'Kings', 'Dragons', 'Tigers',
  'Phoenix', 'Eagles', 'Wolves', 'Knights', 'Guardians', 'Titans', 'Giants',
  'Blades', 'Aces', 'Ninjas', 'Samurai', 'Spartans', 'Vikings'
];

/**
 * Utility functions
 */
const random = {
  int: (min, max) => Math.floor(Math.random() * (max - min + 1)) + min,
  element: (arr) => arr[Math.floor(Math.random() * arr.length)],
  boolean: () => Math.random() > 0.5,
  date: (daysFromNow) => {
    const date = new Date();
    date.setDate(date.getDate() + daysFromNow);
    return date.toISOString();
  },
  pastDate: (daysAgo) => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return date.toISOString();
  }
};

/**
 * Generate a participant name
 */
function generateParticipantName(type = 'INDIVIDUAL') {
  if (type === 'TEAM') {
    return `${random.element(TEAM_PREFIXES)} ${random.element(TEAM_SUFFIXES)}`;
  }
  return `${random.element(FIRST_NAMES)} ${random.element(LAST_NAMES)}`;
}

/**
 * Generate participants
 */
function generateParticipants(count, type = 'INDIVIDUAL') {
  const participants = [];
  const usedNames = new Set();

  for (let i = 0; i < count; i++) {
    let name = generateParticipantName(type);

    // Ensure unique names
    while (usedNames.has(name)) {
      name = generateParticipantName(type);
    }
    usedNames.add(name);

    participants.push({
      id: uuidv4(),
      name,
      type,
      email: type === 'INDIVIDUAL'
        ? `${name.toLowerCase().replace(/\s+/g, '.')}@example.com`
        : null,
      skill_rating: random.int(1000, 3000),
      created_at: random.pastDate(random.int(30, 365))
    });
  }

  return participants;
}

/**
 * Generate tournament participants from participant pool
 */
function generateTournamentParticipants(tournamentId, participants, maxCount = null) {
  const count = maxCount || participants.length;
  const selectedParticipants = participants.slice(0, count);

  return selectedParticipants.map((p, index) => ({
    id: uuidv4(),
    tournament_id: tournamentId,
    participant_id: p.id,
    participant_type: p.type,
    registration_date: random.pastDate(random.int(1, 30)),
    seed: index + 1,
    status: 'REGISTERED'
  }));
}

/**
 * Generate a single-stage tournament
 */
function generateSingleStageTournament(participantCount, formatType = null) {
  const tournament = {
    id: uuidv4(),
    name: `${random.element(GAMES)} Championship ${random.int(2020, 2025)}`,
    game: random.element(GAMES),
    tournament_type: 'SINGLE_STAGE',
    status: 'DRAFT',
    start_date: random.date(random.int(1, 30)),
    end_date: random.date(random.int(31, 60)),
    max_participants: participantCount,
    settings: {
      check_in_required: random.boolean(),
      allow_substitutes: random.boolean()
    },
    created_at: random.pastDate(random.int(30, 90)),
    updated_at: random.pastDate(random.int(1, 29))
  };

  const stage = {
    id: uuidv4(),
    tournament_id: tournament.id,
    stage_order: 1,
    stage_name: 'Main Stage',
    format_type: formatType || random.element(FORMAT_TYPES),
    advancement_rule: null,
    status: 'PENDING',
    settings: generateFormatSettings(formatType || random.element(FORMAT_TYPES))
  };

  return { tournament, stages: [stage] };
}

/**
 * Generate a multi-stage tournament
 */
function generateMultiStageTournament(participantCount) {
  const tournament = {
    id: uuidv4(),
    name: `${random.element(GAMES)} Grand Championship ${random.int(2020, 2025)}`,
    game: random.element(GAMES),
    tournament_type: 'MULTI_STAGE',
    status: 'DRAFT',
    start_date: random.date(random.int(1, 30)),
    end_date: random.date(random.int(61, 90)),
    max_participants: participantCount,
    settings: {
      check_in_required: true,
      allow_substitutes: false,
      multi_stage_config: {
        total_stages: 2
      }
    },
    created_at: random.pastDate(random.int(30, 90)),
    updated_at: random.pastDate(random.int(1, 29))
  };

  // Stage 1: Group Stage or Swiss
  const stage1Format = random.element(['ROUND_ROBIN', 'SWISS']);
  const stage1 = {
    id: uuidv4(),
    tournament_id: tournament.id,
    stage_order: 1,
    stage_name: stage1Format === 'ROUND_ROBIN' ? 'Group Stage' : 'Swiss Rounds',
    format_type: stage1Format,
    advancement_rule: {
      type: stage1Format === 'ROUND_ROBIN' ? 'TOP_N_PER_GROUP' : 'TOP_N',
      value: 8,
      groups_count: stage1Format === 'ROUND_ROBIN' ? 4 : null
    },
    status: 'PENDING',
    settings: generateFormatSettings(stage1Format)
  };

  // Stage 2: Playoffs (Single or Double Elim)
  const stage2Format = random.element(['SINGLE_ELIM', 'DOUBLE_ELIM']);
  const stage2 = {
    id: uuidv4(),
    tournament_id: tournament.id,
    stage_order: 2,
    stage_name: 'Playoffs',
    format_type: stage2Format,
    advancement_rule: null,
    status: 'PENDING',
    settings: generateFormatSettings(stage2Format)
  };

  return { tournament, stages: [stage1, stage2] };
}

/**
 * Generate format-specific settings
 */
function generateFormatSettings(formatType) {
  const baseSettings = {
    best_of: random.element([1, 3, 5])
  };

  switch (formatType) {
    case 'SWISS':
      return {
        ...baseSettings,
        rounds: random.int(4, 7),
        pairing_method: 'SWISS',
        allow_draws: true
      };

    case 'ROUND_ROBIN':
      return {
        ...baseSettings,
        double_round_robin: random.boolean()
      };

    case 'DOUBLE_ELIM':
      return {
        ...baseSettings,
        grand_final_reset: true
      };

    case 'FREE_FOR_ALL':
    case 'GRAND_PRIX':
      return {
        players_per_match: random.int(4, 8),
        total_rounds: random.int(5, 10),
        scoring_system: 'POINTS',
        points_distribution: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]
      };

    case 'TIME_TRIAL':
      return {
        attempts_per_player: random.int(1, 3),
        time_limit_seconds: random.int(60, 300)
      };

    default:
      return baseSettings;
  }
}

/**
 * Generate complete tournament with all data
 */
function generateCompleteTournament(config = {}) {
  const {
    participantCount = random.int(8, 32),
    participantType = 'INDIVIDUAL',
    isMultiStage = random.boolean(),
    formatType = null
  } = config;

  // Generate base tournament
  const { tournament, stages } = isMultiStage
    ? generateMultiStageTournament(participantCount)
    : generateSingleStageTournament(participantCount, formatType);

  // Generate participants
  const participants = generateParticipants(participantCount, participantType);

  // Generate tournament participants
  const tournamentParticipants = generateTournamentParticipants(
    tournament.id,
    participants,
    tournament.max_participants
  );

  return {
    tournament,
    stages,
    participants,
    tournamentParticipants
  };
}

/**
 * Generate multiple tournaments
 */
function generateTournamentSet(count = 5) {
  const tournaments = [];

  for (let i = 0; i < count; i++) {
    tournaments.push(generateCompleteTournament({
      participantCount: random.element([8, 16, 32, 64]),
      participantType: random.element(['INDIVIDUAL', 'TEAM']),
      isMultiStage: random.boolean()
    }));
  }

  return tournaments;
}

/**
 * Generate specific tournament scenarios for testing
 */
function generateTestScenarios() {
  return {
    scenario_1_single_elim_8: generateCompleteTournament({
      participantCount: 8,
      participantType: 'INDIVIDUAL',
      isMultiStage: false,
      formatType: 'SINGLE_ELIM'
    }),

    scenario_2_double_elim_16: generateCompleteTournament({
      participantCount: 16,
      participantType: 'INDIVIDUAL',
      isMultiStage: false,
      formatType: 'DOUBLE_ELIM'
    }),

    scenario_3_swiss_32: generateCompleteTournament({
      participantCount: 32,
      participantType: 'INDIVIDUAL',
      isMultiStage: false,
      formatType: 'SWISS'
    }),

    scenario_4_round_robin_12: generateCompleteTournament({
      participantCount: 12,
      participantType: 'TEAM',
      isMultiStage: false,
      formatType: 'ROUND_ROBIN'
    }),

    scenario_5_multi_stage_32: generateCompleteTournament({
      participantCount: 32,
      participantType: 'INDIVIDUAL',
      isMultiStage: true
    }),

    scenario_6_grand_prix_24: generateCompleteTournament({
      participantCount: 24,
      participantType: 'INDIVIDUAL',
      isMultiStage: false,
      formatType: 'GRAND_PRIX'
    })
  };
}

module.exports = {
  generateParticipants,
  generateTournamentParticipants,
  generateSingleStageTournament,
  generateMultiStageTournament,
  generateCompleteTournament,
  generateTournamentSet,
  generateTestScenarios,
  random
};
