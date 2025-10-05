/**
 * Match Service
 *
 * Handles match operations, results submission, and status management
 */

class MatchService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Get match by ID with participants
   */
  async getById(matchId) {
    const { data, error } = await this.db
      .from('matches')
      .select(`
        *,
        match_participants(
          *,
          stage_participant:stage_participants(
            *,
            tournament_participant:tournament_participants(
              *,
              participant:participants(*)
            )
          )
        )
      `)
      .eq('id', matchId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw new Error(`Failed to get match: ${error.message}`);
    }

    return data;
  }

  /**
   * Get all matches for a stage
   */
  async getByStage(stageId, filters = {}) {
    let query = this.db
      .from('matches')
      .select(`
        *,
        match_participants(
          *,
          stage_participant:stage_participants(
            tournament_participant:tournament_participants(
              participant:participants(name, type)
            )
          )
        )
      `)
      .eq('stage_id', stageId);

    if (filters.round_number) {
      query = query.eq('round_number', filters.round_number);
    }

    if (filters.status) {
      query = query.eq('status', filters.status);
    }

    query = query.order('round_number').order('match_number');

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to get matches: ${error.message}`);
    }

    return data;
  }

  /**
   * Update match status
   */
  async updateStatus(matchId, status) {
    const validStatuses = ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

    if (!validStatuses.includes(status)) {
      throw new Error('Invalid match status');
    }

    const updates = { status };

    if (status === 'COMPLETED') {
      updates.completed_at = new Date().toISOString();
    }

    const { data, error } = await this.db
      .from('matches')
      .update(updates)
      .eq('id', matchId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update match status: ${error.message}`);
    }

    return data;
  }

  /**
   * Submit match result
   */
  async submitResult(matchId, results) {
    // Validate match exists
    const { data: match, error: matchError } = await this.db
      .from('matches')
      .select('*')
      .eq('id', matchId)
      .single();

    if (matchError || !match) {
      throw new Error('Match not found');
    }

    // Update match participants with results
    const updates = [];

    for (const result of results) {
      const { stage_participant_id, placement, score, time, result: resultType, points_earned } = result;

      updates.push({
        match_id: matchId,
        stage_participant_id,
        placement: placement || null,
        score: score || null,
        time: time || null,
        result: resultType || null,
        points_earned: points_earned || 0
      });
    }

    // Delete existing match participants and insert new ones
    await this.db
      .from('match_participants')
      .delete()
      .eq('match_id', matchId);

    const { data, error } = await this.db
      .from('match_participants')
      .insert(updates)
      .select();

    if (error) {
      throw new Error(`Failed to submit match result: ${error.message}`);
    }

    // Update match status to completed
    await this.updateStatus(matchId, 'COMPLETED');

    return data;
  }

  /**
   * Quick submit 1v1 match result
   */
  async submitWinner(matchId, winnerStageParticipantId) {
    const match = await this.getById(matchId);

    if (!match) {
      throw new Error('Match not found');
    }

    if (match.match_participants.length !== 2) {
      throw new Error('This method is only for 1v1 matches');
    }

    const results = match.match_participants.map(mp => ({
      stage_participant_id: mp.stage_participant_id,
      placement: mp.stage_participant_id === winnerStageParticipantId ? 1 : 2,
      result: mp.stage_participant_id === winnerStageParticipantId ? 'WIN' : 'LOSS',
      points_earned: mp.stage_participant_id === winnerStageParticipantId ? 3 : 0
    }));

    return await this.submitResult(matchId, results);
  }

  /**
   * Record a forfeit
   */
  async recordForfeit(matchId, forfeitingStageParticipantId) {
    const match = await this.getById(matchId);

    if (!match) {
      throw new Error('Match not found');
    }

    const results = match.match_participants.map(mp => ({
      stage_participant_id: mp.stage_participant_id,
      result: mp.stage_participant_id === forfeitingStageParticipantId ? 'FORFEIT' : 'WIN',
      placement: mp.stage_participant_id === forfeitingStageParticipantId ? 2 : 1,
      points_earned: mp.stage_participant_id === forfeitingStageParticipantId ? 0 : 3
    }));

    return await this.submitResult(matchId, results);
  }

  /**
   * Get match participants
   */
  async getParticipants(matchId) {
    const { data, error } = await this.db
      .from('match_participants')
      .select(`
        *,
        stage_participant:stage_participants(
          *,
          tournament_participant:tournament_participants(
            *,
            participant:participants(*)
          )
        )
      `)
      .eq('match_id', matchId);

    if (error) {
      throw new Error(`Failed to get match participants: ${error.message}`);
    }

    return data;
  }

  /**
   * Assign participants to match
   */
  async assignParticipants(matchId, stageParticipantIds) {
    // Clear existing participants
    await this.db
      .from('match_participants')
      .delete()
      .eq('match_id', matchId);

    const matchParticipants = stageParticipantIds.map((spId, index) => ({
      match_id: matchId,
      stage_participant_id: spId,
      slot_position: index + 1
    }));

    const { data, error } = await this.db
      .from('match_participants')
      .insert(matchParticipants)
      .select();

    if (error) {
      throw new Error(`Failed to assign participants: ${error.message}`);
    }

    return data;
  }

  /**
   * Get upcoming matches for a participant
   */
  async getUpcomingForParticipant(participantId) {
    const { data, error } = await this.db
      .from('match_participants')
      .select(`
        *,
        match:matches(
          *,
          stage:stages(
            *,
            tournament:tournaments(*)
          )
        )
      `)
      .eq('stage_participant.tournament_participant.participant_id', participantId)
      .in('match.status', ['SCHEDULED', 'IN_PROGRESS'])
      .order('match.scheduled_time', { ascending: true });

    if (error) {
      throw new Error(`Failed to get upcoming matches: ${error.message}`);
    }

    return data;
  }

  /**
   * Delete match
   */
  async delete(matchId) {
    const { error } = await this.db
      .from('matches')
      .delete()
      .eq('id', matchId);

    if (error) {
      throw new Error(`Failed to delete match: ${error.message}`);
    }

    return { success: true };
  }

  /**
   * Cancel match
   */
  async cancel(matchId) {
    return await this.updateStatus(matchId, 'CANCELLED');
  }

  /**
   * Reset match (clear results)
   */
  async reset(matchId) {
    // Delete all match participants
    await this.db
      .from('match_participants')
      .delete()
      .eq('match_id', matchId);

    // Reset match status
    return await this.updateStatus(matchId, 'SCHEDULED');
  }
}

module.exports = MatchService;
