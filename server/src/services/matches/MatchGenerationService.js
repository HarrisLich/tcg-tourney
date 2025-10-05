/**
 * Match Generation Service
 *
 * Handles match/bracket generation for all tournament formats
 */

class MatchGenerationService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Generate matches for a stage based on format type
   */
  async generateMatches(stageId) {
    // Get stage details
    const { data: stage, error: stageError } = await this.db
      .from('stages')
      .select('*')
      .eq('id', stageId)
      .single();

    if (stageError) {
      throw new Error(`Failed to get stage: ${stageError.message}`);
    }

    // Get stage participants
    const { data: stageParticipants, error: spError } = await this.db
      .from('stage_participants')
      .select('*')
      .eq('stage_id', stageId)
      .order('id');

    if (spError) {
      throw new Error(`Failed to get stage participants: ${spError.message}`);
    }

    if (stageParticipants.length === 0) {
      throw new Error('No participants in stage');
    }

    // Generate matches based on format
    let matches = [];

    switch (stage.format_type) {
      case 'SINGLE_ELIM':
        matches = this.generateSingleElimination(stageParticipants, stage);
        break;

      case 'DOUBLE_ELIM':
        matches = this.generateDoubleElimination(stageParticipants, stage);
        break;

      case 'ROUND_ROBIN':
        matches = this.generateRoundRobin(stageParticipants, stage);
        break;

      case 'SWISS':
        matches = this.generateSwissRound(stageParticipants, stage, 1);
        break;

      case 'GRAND_PRIX':
      case 'FREE_FOR_ALL':
        matches = this.generateMultiPlayerRounds(stageParticipants, stage);
        break;

      case 'TIME_TRIAL':
        matches = this.generateTimeTrial(stageParticipants, stage);
        break;

      default:
        throw new Error(`Unsupported format type: ${stage.format_type}`);
    }

    // Insert matches into database
    if (matches.length > 0) {
      const { data: insertedMatches, error: matchError } = await this.db
        .from('matches')
        .insert(matches)
        .select();

      if (matchError) {
        throw new Error(`Failed to create matches: ${matchError.message}`);
      }

      return insertedMatches;
    }

    return [];
  }

  /**
   * Generate Single Elimination bracket
   */
  generateSingleElimination(participants, stage) {
    const matches = [];
    const participantCount = participants.length;

    // Calculate number of rounds needed
    const rounds = Math.ceil(Math.log2(participantCount));

    // First round: pair up participants
    let roundNumber = 1;
    let matchNumber = 1;

    for (let i = 0; i < participantCount; i += 2) {
      if (i + 1 < participantCount) {
        matches.push({
          stage_id: stage.id,
          match_type: 'STANDARD',
          round_number: roundNumber,
          match_number: matchNumber++,
          status: 'SCHEDULED',
          settings: stage.settings || {}
        });
      }
    }

    return matches;
  }

  /**
   * Generate Double Elimination bracket
   */
  generateDoubleElimination(participants, stage) {
    const matches = [];
    const participantCount = participants.length;

    // Winners bracket (first round)
    let matchNumber = 1;
    for (let i = 0; i < participantCount; i += 2) {
      if (i + 1 < participantCount) {
        matches.push({
          stage_id: stage.id,
          match_type: 'WINNERS_BRACKET',
          round_number: 1,
          match_number: matchNumber++,
          status: 'SCHEDULED',
          settings: stage.settings || {}
        });
      }
    }

    return matches;
  }

  /**
   * Generate Round Robin matches
   */
  generateRoundRobin(participants, stage) {
    const matches = [];
    let matchNumber = 1;
    let roundNumber = 1;

    // Every participant plays every other participant
    for (let i = 0; i < participants.length; i++) {
      for (let j = i + 1; j < participants.length; j++) {
        matches.push({
          stage_id: stage.id,
          match_type: 'STANDARD',
          round_number: roundNumber,
          match_number: matchNumber++,
          status: 'SCHEDULED',
          settings: stage.settings || {}
        });
      }
    }

    return matches;
  }

  /**
   * Generate Swiss format matches for a specific round
   */
  generateSwissRound(participants, stage, roundNumber) {
    const matches = [];

    // For first round, pair sequentially
    // For subsequent rounds, pair by standings (would need standings data)
    let matchNumber = 1;

    for (let i = 0; i < participants.length; i += 2) {
      if (i + 1 < participants.length) {
        matches.push({
          stage_id: stage.id,
          match_type: 'STANDARD',
          round_number: roundNumber,
          match_number: matchNumber++,
          status: 'SCHEDULED',
          pairing_method: 'SWISS',
          settings: stage.settings || {}
        });
      }
    }

    return matches;
  }

  /**
   * Generate multi-player rounds (Grand Prix, FFA)
   */
  generateMultiPlayerRounds(participants, stage) {
    const matches = [];
    const settings = stage.settings || {};
    const totalRounds = settings.total_rounds || 5;
    const playersPerMatch = settings.players_per_match || participants.length;

    for (let round = 1; round <= totalRounds; round++) {
      matches.push({
        stage_id: stage.id,
        match_type: 'STANDARD',
        round_number: round,
        match_number: 1,
        status: 'SCHEDULED',
        settings: stage.settings || {}
      });
    }

    return matches;
  }

  /**
   * Generate time trial matches
   */
  generateTimeTrial(participants, stage) {
    const matches = [];
    const settings = stage.settings || {};
    const attemptsPerPlayer = settings.attempts_per_player || 1;

    // Create one match per attempt
    for (let attempt = 1; attempt <= attemptsPerPlayer; attempt++) {
      matches.push({
        stage_id: stage.id,
        match_type: 'STANDARD',
        round_number: attempt,
        match_number: 1,
        status: 'SCHEDULED',
        settings: stage.settings || {}
      });
    }

    return matches;
  }

  /**
   * Assign participants to a match
   */
  async assignParticipantsToMatch(matchId, participantIds) {
    const matchParticipants = participantIds.map((spId, index) => ({
      match_id: matchId,
      stage_participant_id: spId,
      slot_position: index + 1,
      status: 'SCHEDULED'
    }));

    const { data, error } = await this.db
      .from('match_participants')
      .insert(matchParticipants)
      .select();

    if (error) {
      throw new Error(`Failed to assign participants to match: ${error.message}`);
    }

    return data;
  }

  /**
   * Generate next round of matches based on previous results
   */
  async generateNextRound(stageId, roundNumber) {
    const { data: stage, error: stageError } = await this.db
      .from('stages')
      .select('*')
      .eq('id', stageId)
      .single();

    if (stageError) {
      throw new Error(`Failed to get stage: ${stageError.message}`);
    }

    if (stage.format_type === 'SWISS') {
      // Get current standings
      const { data: standings } = await this.db
        .from('standings')
        .select('*')
        .eq('stage_id', stageId)
        .order('rank');

      if (!standings || standings.length === 0) {
        throw new Error('No standings found for Swiss pairing');
      }

      // Get stage participants
      const { data: stageParticipants } = await this.db
        .from('stage_participants')
        .select('*')
        .eq('stage_id', stageId);

      // Generate next round
      const matches = this.generateSwissRound(stageParticipants, stage, roundNumber);

      const { data: insertedMatches, error: matchError } = await this.db
        .from('matches')
        .insert(matches)
        .select();

      if (matchError) {
        throw new Error(`Failed to create next round: ${matchError.message}`);
      }

      return insertedMatches;
    }

    throw new Error('Next round generation not supported for this format');
  }
}

module.exports = MatchGenerationService;
