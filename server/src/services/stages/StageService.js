/**
 * Stage Service
 *
 * Handles tournament stage operations and lifecycle
 */

class StageService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create a new stage
   */
  async create(stageData) {
    const {
      tournament_id,
      stage_order,
      stage_name,
      format_type,
      advancement_rule,
      settings
    } = stageData;

    const validFormats = [
      'SINGLE_ELIM', 'DOUBLE_ELIM', 'ROUND_ROBIN', 'SWISS',
      'FREE_FOR_ALL', 'LEADERBOARD', 'TIME_TRIAL', 'SINGLE_RACE', 'GRAND_PRIX'
    ];

    if (!validFormats.includes(format_type)) {
      throw new Error(`Invalid format type: ${format_type}`);
    }

    const { data, error } = await this.db
      .from('stages')
      .insert({
        tournament_id,
        stage_order: stage_order || 1,
        stage_name: stage_name || 'Main Stage',
        format_type,
        advancement_rule: advancement_rule || null,
        status: 'PENDING',
        settings: settings || {}
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create stage: ${error.message}`);
    }

    return data;
  }

  /**
   * Get stage by ID
   */
  async getById(stageId) {
    const { data, error } = await this.db
      .from('stages')
      .select(`
        *,
        tournament:tournaments(*),
        stage_participants(
          *,
          tournament_participant:tournament_participants(
            *,
            participant:participants(*)
          )
        )
      `)
      .eq('id', stageId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw new Error(`Failed to get stage: ${error.message}`);
    }

    return data;
  }

  /**
   * Get all stages for a tournament
   */
  async getByTournament(tournamentId) {
    const { data, error } = await this.db
      .from('stages')
      .select('*')
      .eq('tournament_id', tournamentId)
      .order('stage_order');

    if (error) {
      throw new Error(`Failed to get stages: ${error.message}`);
    }

    return data;
  }

  /**
   * Add participants to stage
   */
  async addParticipants(stageId, tournamentParticipantIds) {
    const stageParticipants = tournamentParticipantIds.map(tpId => ({
      stage_id: stageId,
      tournament_participant_id: tpId,
      current_bracket: 'MAIN',
      is_eliminated: false
    }));

    const { data, error } = await this.db
      .from('stage_participants')
      .insert(stageParticipants)
      .select();

    if (error) {
      throw new Error(`Failed to add participants to stage: ${error.message}`);
    }

    return data;
  }

  /**
   * Initialize stage with all tournament participants
   */
  async initializeWithAllParticipants(stageId) {
    // Get tournament ID from stage
    const { data: stage } = await this.db
      .from('stages')
      .select('tournament_id')
      .eq('id', stageId)
      .single();

    if (!stage) {
      throw new Error('Stage not found');
    }

    // Get all checked-in or registered tournament participants
    const { data: tournamentParticipants } = await this.db
      .from('tournament_participants')
      .select('id')
      .eq('tournament_id', stage.tournament_id)
      .in('status', ['REGISTERED', 'CHECKED_IN', 'ACTIVE']);

    if (!tournamentParticipants || tournamentParticipants.length === 0) {
      throw new Error('No participants available for stage');
    }

    const tpIds = tournamentParticipants.map(tp => tp.id);
    return await this.addParticipants(stageId, tpIds);
  }

  /**
   * Start a stage
   */
  async start(stageId) {
    // Update status to active
    const { data, error } = await this.db
      .from('stages')
      .update({ status: 'ACTIVE' })
      .eq('id', stageId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to start stage: ${error.message}`);
    }

    // Update tournament participants to active
    const { data: stageParticipants } = await this.db
      .from('stage_participants')
      .select('tournament_participant_id')
      .eq('stage_id', stageId);

    if (stageParticipants && stageParticipants.length > 0) {
      const tpIds = stageParticipants.map(sp => sp.tournament_participant_id);

      await this.db
        .from('tournament_participants')
        .update({ status: 'ACTIVE' })
        .in('id', tpIds);
    }

    return data;
  }

  /**
   * Complete a stage
   */
  async complete(stageId) {
    const { data, error } = await this.db
      .from('stages')
      .update({ status: 'COMPLETED' })
      .eq('id', stageId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to complete stage: ${error.message}`);
    }

    return data;
  }

  /**
   * Get stage participants
   */
  async getParticipants(stageId) {
    const { data, error } = await this.db
      .from('stage_participants')
      .select(`
        *,
        tournament_participant:tournament_participants(
          *,
          participant:participants(*)
        )
      `)
      .eq('stage_id', stageId);

    if (error) {
      throw new Error(`Failed to get stage participants: ${error.message}`);
    }

    return data;
  }

  /**
   * Eliminate a participant from stage
   */
  async eliminateParticipant(stageParticipantId, round) {
    const { data, error } = await this.db
      .from('stage_participants')
      .update({
        is_eliminated: true,
        elimination_round: round
      })
      .eq('id', stageParticipantId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to eliminate participant: ${error.message}`);
    }

    // Update tournament participant status
    if (data && data.tournament_participant_id) {
      await this.db
        .from('tournament_participants')
        .update({ status: 'ELIMINATED' })
        .eq('id', data.tournament_participant_id);
    }

    return data;
  }

  /**
   * Move participant to losers bracket (Double Elim)
   */
  async moveToLosersBracket(stageParticipantId) {
    const { data, error } = await this.db
      .from('stage_participants')
      .update({ current_bracket: 'LOSERS' })
      .eq('id', stageParticipantId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to move to losers bracket: ${error.message}`);
    }

    return data;
  }

  /**
   * Get advancing participants based on advancement rule
   */
  async getAdvancingParticipants(stageId) {
    const stage = await this.getById(stageId);

    if (!stage || !stage.advancement_rule) {
      return [];
    }

    // Get standings
    const { data: standings } = await this.db
      .from('standings')
      .select('*')
      .eq('stage_id', stageId)
      .eq('is_advancing', true)
      .order('rank');

    if (!standings) {
      return [];
    }

    // Get stage participants for advancing standings
    const spIds = standings.map(s => s.stage_participant_id);

    const { data: stageParticipants } = await this.db
      .from('stage_participants')
      .select(`
        *,
        tournament_participant:tournament_participants(*)
      `)
      .in('id', spIds);

    return stageParticipants || [];
  }

  /**
   * Update stage settings
   */
  async updateSettings(stageId, settings) {
    const { data, error } = await this.db
      .from('stages')
      .update({ settings })
      .eq('id', stageId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update stage settings: ${error.message}`);
    }

    return data;
  }

  /**
   * Delete stage
   */
  async delete(stageId) {
    const { error } = await this.db
      .from('stages')
      .delete()
      .eq('id', stageId);

    if (error) {
      throw new Error(`Failed to delete stage: ${error.message}`);
    }

    return { success: true };
  }
}

module.exports = StageService;
