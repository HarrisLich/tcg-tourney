/**
 * Tournament Format Configuration
 * 
 * Defines all supported tournament formats with their characteristics,
 * UI components, and configuration options.
 */

export const TOURNAMENT_FORMATS = {
  SINGLE_ELIM: {
    id: 'SINGLE_ELIM',
    name: 'Single Elimination',
    description: 'Players are eliminated after one loss. Winner takes all.',
    icon: '🏆',
    minParticipants: 2,
    maxParticipants: 1024,
    defaultRounds: null, // Calculated based on participants
    bracketType: 'elimination',
    supportsByes: true,
    supportsSeeding: true,
    matchTypes: ['ELIMINATION'],
    uiComponents: {
      bracket: 'SingleElimBracket',
      standings: 'EliminationStandings',
      matchCard: 'StandardMatchCard'
    },
    settings: {
      bestOf: { type: 'number', default: 1, min: 1, max: 7 },
      allowDraws: { type: 'boolean', default: false },
      seedingMethod: { type: 'select', options: ['RANDOM', 'SKILL_RATING', 'MANUAL'] }
    }
  },

  DOUBLE_ELIM: {
    id: 'DOUBLE_ELIM',
    name: 'Double Elimination',
    description: 'Players must lose twice to be eliminated. More fair than single elim.',
    icon: '⚔️',
    minParticipants: 4,
    maxParticipants: 512,
    defaultRounds: null,
    bracketType: 'double-elimination',
    supportsByes: true,
    supportsSeeding: true,
    matchTypes: ['WINNERS', 'LOSERS', 'GRAND_FINAL'],
    uiComponents: {
      bracket: 'DoubleElimBracket',
      standings: 'EliminationStandings',
      matchCard: 'StandardMatchCard'
    },
    settings: {
      bestOf: { type: 'number', default: 1, min: 1, max: 7 },
      allowDraws: { type: 'boolean', default: false },
      seedingMethod: { type: 'select', options: ['RANDOM', 'SKILL_RATING', 'MANUAL'] }
    }
  },

  SWISS: {
    id: 'SWISS',
    name: 'Swiss System',
    description: 'Players with similar records are paired. Everyone plays same number of rounds.',
    icon: '🔄',
    minParticipants: 4,
    maxParticipants: 1024,
    defaultRounds: 5,
    bracketType: 'swiss',
    supportsByes: false,
    supportsSeeding: true,
    matchTypes: ['SWISS_ROUND'],
    uiComponents: {
      bracket: 'SwissPairings',
      standings: 'SwissStandings',
      matchCard: 'SwissMatchCard'
    },
    settings: {
      rounds: { type: 'number', default: 5, min: 3, max: 10 },
      bestOf: { type: 'number', default: 3, min: 1, max: 7 },
      allowDraws: { type: 'boolean', default: true },
      pairingMethod: { type: 'select', options: ['SWISS', 'MANUAL'] },
      pointsWin: { type: 'number', default: 3, min: 1, max: 10 },
      pointsDraw: { type: 'number', default: 1, min: 0, max: 5 },
      pointsLoss: { type: 'number', default: 0, min: 0, max: 5 }
    }
  },

  ROUND_ROBIN: {
    id: 'ROUND_ROBIN',
    name: 'Round Robin',
    description: 'Every participant plays every other participant once.',
    icon: '🔄',
    minParticipants: 3,
    maxParticipants: 16,
    defaultRounds: null, // Calculated: n*(n-1)/2
    bracketType: 'round-robin',
    supportsByes: false,
    supportsSeeding: false,
    matchTypes: ['ROUND_ROBIN'],
    uiComponents: {
      bracket: 'RoundRobinSchedule',
      standings: 'RoundRobinStandings',
      matchCard: 'StandardMatchCard'
    },
    settings: {
      bestOf: { type: 'number', default: 1, min: 1, max: 7 },
      allowDraws: { type: 'boolean', default: true },
      pointsWin: { type: 'number', default: 3, min: 1, max: 10 },
      pointsDraw: { type: 'number', default: 1, min: 0, max: 5 },
      pointsLoss: { type: 'number', default: 0, min: 0, max: 5 }
    }
  },

  GRAND_PRIX: {
    id: 'GRAND_PRIX',
    name: 'Grand Prix',
    description: 'Points-based racing format. Multiple races with cumulative scoring.',
    icon: '🏁',
    minParticipants: 4,
    maxParticipants: 64,
    defaultRounds: 8,
    bracketType: 'grand-prix',
    supportsByes: false,
    supportsSeeding: true,
    matchTypes: ['RACE'],
    uiComponents: {
      bracket: 'GrandPrixSchedule',
      standings: 'GrandPrixStandings',
      matchCard: 'RaceMatchCard'
    },
    settings: {
      races: { type: 'number', default: 8, min: 3, max: 20 },
      bestOf: { type: 'number', default: 1, min: 1, max: 3 },
      allowDraws: { type: 'boolean', default: false },
      scoringSystem: { type: 'select', options: ['STANDARD', 'CUSTOM'] },
      pointsDistribution: { type: 'array', default: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1] }
    }
  },

  MULTI_STAGE: {
    id: 'MULTI_STAGE',
    name: 'Multi-Stage',
    description: 'Combination of multiple formats. E.g., Swiss rounds followed by elimination playoffs.',
    icon: '🏗️',
    minParticipants: 8,
    maxParticipants: 1024,
    defaultRounds: null,
    bracketType: 'multi-stage',
    supportsByes: true,
    supportsSeeding: true,
    matchTypes: ['STAGE_ADVANCEMENT'],
    uiComponents: {
      bracket: 'MultiStageBracket',
      standings: 'MultiStageStandings',
      matchCard: 'StandardMatchCard'
    },
    settings: {
      stages: { type: 'array', default: [] },
      advancementRule: { type: 'select', options: ['TOP_N', 'PERCENTAGE', 'POINTS_THRESHOLD'] }
    }
  }
};

/**
 * Get format configuration by ID
 */
export function getFormatConfig(formatId) {
  return TOURNAMENT_FORMATS[formatId] || null;
}

/**
 * Get all available formats
 */
export function getAllFormats() {
  return Object.values(TOURNAMENT_FORMATS);
}

/**
 * Get formats suitable for participant count
 */
export function getFormatsForParticipantCount(count) {
  return getAllFormats().filter(format => 
    count >= format.minParticipants && count <= format.maxParticipants
  );
}

/**
 * Calculate expected match count for a format
 */
export function calculateMatchCount(formatId, participantCount) {
  const format = getFormatConfig(formatId);
  if (!format) return 0;

  switch (formatId) {
    case 'SINGLE_ELIM':
      return participantCount - 1;
    
    case 'DOUBLE_ELIM':
      return (participantCount * 2) - 2;
    
    case 'ROUND_ROBIN':
      return (participantCount * (participantCount - 1)) / 2;
    
    case 'SWISS':
      return format.defaultRounds * Math.ceil(participantCount / 2);
    
    case 'GRAND_PRIX':
      return format.defaultRounds * Math.ceil(participantCount / 2);
    
    default:
      return 0;
  }
}

/**
 * Get default settings for a format
 */
export function getDefaultSettings(formatId) {
  const format = getFormatConfig(formatId);
  if (!format) return {};

  const settings = {};
  Object.entries(format.settings).forEach(([key, config]) => {
    settings[key] = config.default;
  });
  
  return settings;
}

/**
 * Validate format settings
 */
export function validateFormatSettings(formatId, settings) {
  const format = getFormatConfig(formatId);
  if (!format) return { valid: false, errors: ['Invalid format'] };

  const errors = [];
  
  Object.entries(format.settings).forEach(([key, config]) => {
    const value = settings[key];
    
    if (config.type === 'number') {
      if (typeof value !== 'number') {
        errors.push(`${key} must be a number`);
      } else if (config.min !== undefined && value < config.min) {
        errors.push(`${key} must be at least ${config.min}`);
      } else if (config.max !== undefined && value > config.max) {
        errors.push(`${key} must be at most ${config.max}`);
      }
    } else if (config.type === 'boolean') {
      if (typeof value !== 'boolean') {
        errors.push(`${key} must be true or false`);
      }
    } else if (config.type === 'select') {
      if (!config.options.includes(value)) {
        errors.push(`${key} must be one of: ${config.options.join(', ')}`);
      }
    }
  });

  return {
    valid: errors.length === 0,
    errors
  };
}

