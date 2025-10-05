/**
 * Standings Service
 *
 * Handles standings calculation and ranking logic
 */

class StandingsService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Calculate and update standings for a stage
   */
  async calculateStandings(stageId) {
    // Get stage details
    const { data: stage } = await this.db
      .from('stages')
      .select('*, tournament:tournaments(*)')
      .eq('id', stageId)
      .single();

    if (!stage) {
      throw new Error('Stage not found');
    }

    // Get all match participants for this stage
    const { data: matchParticipants } = await this.db
      .from('match_participants')
      .select(`
        *,
        match:matches!inner(stage_id, status)
      `)
      .eq('match.stage_id', stageId)
      .eq('match.status', 'COMPLETED');

    // Get stage participants
    const { data: stageParticipants } = await this.db
      .from('stage_participants')
      .select('*')
      .eq('stage_id', stageId);

    if (!stageParticipants) {
      return [];
    }

    // Calculate stats for each participant
    const stats = new Map();

    stageParticipants.forEach(sp => {
      stats.set(sp.id, {
        stage_participant_id: sp.id,
        matches_played: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        total_points: 0,
        total_score: 0,
        game_win_percentage: 0
      });
    });

    // Process match results
    if (matchParticipants) {
      matchParticipants.forEach(mp => {
        const stat = stats.get(mp.stage_participant_id);
        if (!stat) return;

        stat.matches_played++;

        if (mp.result === 'WIN') stat.wins++;
        else if (mp.result === 'LOSS') stat.losses++;
        else if (mp.result === 'DRAW') stat.draws++;

        stat.total_points += mp.points_earned || 0;
        stat.total_score += mp.score || 0;
      });
    }

    // Calculate win percentages
    stats.forEach(stat => {
      if (stat.matches_played > 0) {
        stat.game_win_percentage = (stat.wins / stat.matches_played) * 100;
      }
    });

    // Sort by ranking criteria
    const sortedStats = Array.from(stats.values()).sort((a, b) => {
      // Primary: total points
      if (b.total_points !== a.total_points) {
        return b.total_points - a.total_points;
      }
      // Secondary: wins
      if (b.wins !== a.wins) {
        return b.wins - a.wins;
      }
      // Tertiary: win percentage
      return b.game_win_percentage - a.game_win_percentage;
    });

    // Assign ranks and determine advancing
    const advancementRule = stage.advancement_rule;
    const standingsData = sortedStats.map((stat, index) => {
      const rank = index + 1;
      let is_advancing = false;

      if (advancementRule) {
        if (advancementRule.type === 'TOP_N') {
          is_advancing = rank <= advancementRule.value;
        } else if (advancementRule.type === 'TOP_N_PER_GROUP') {
          // Would need group logic here
          is_advancing = rank <= advancementRule.value;
        } else if (advancementRule.type === 'TOP_PERCENTAGE') {
          const cutoff = Math.ceil(sortedStats.length * (advancementRule.value / 100));
          is_advancing = rank <= cutoff;
        }
      }

      return {
        stage_id: stageId,
        stage_participant_id: stat.stage_participant_id,
        rank,
        matches_played: stat.matches_played,
        wins: stat.wins,
        losses: stat.losses,
        draws: stat.draws,
        total_points: stat.total_points,
        game_win_percentage: stat.game_win_percentage,
        is_advancing
      };
    });

    // Delete existing standings and insert new ones
    await this.db
      .from('standings')
      .delete()
      .eq('stage_id', stageId);

    if (standingsData.length > 0) {
      const { data, error } = await this.db
        .from('standings')
        .insert(standingsData)
        .select();

      if (error) {
        throw new Error(`Failed to update standings: ${error.message}`);
      }

      return data;
    }

    return [];
  }

  /**
   * Get standings for a stage
   */
  async getByStage(stageId, groupId = null) {
    let query = this.db
      .from('standings')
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
      .eq('stage_id', stageId)
      .order('rank');

    if (groupId) {
      query = query.eq('group_id', groupId);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to get standings: ${error.message}`);
    }

    return data;
  }

  /**
   * Get standing for a specific participant
   */
  async getForParticipant(stageId, stageParticipantId) {
    const { data, error } = await this.db
      .from('standings')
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
      .eq('stage_id', stageId)
      .eq('stage_participant_id', stageParticipantId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw new Error(`Failed to get participant standing: ${error.message}`);
    }

    return data;
  }

  /**
   * Get top N participants
   */
  async getTopN(stageId, count) {
    const { data, error } = await this.db
      .from('standings')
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
      .eq('stage_id', stageId)
      .order('rank')
      .limit(count);

    if (error) {
      throw new Error(`Failed to get top participants: ${error.message}`);
    }

    return data;
  }

  /**
   * Get advancing participants
   */
  async getAdvancing(stageId) {
    const { data, error } = await this.db
      .from('standings')
      .select(`
        *,
        stage_participant:stage_participants(
          *,
          tournament_participant:tournament_participants(*)
        )
      `)
      .eq('stage_id', stageId)
      .eq('is_advancing', true)
      .order('rank');

    if (error) {
      throw new Error(`Failed to get advancing participants: ${error.message}`);
    }

    return data;
  }

  /**
   * Recalculate standings after match result
   */
  async recalculateAfterMatch(matchId) {
    // Get stage ID from match
    const { data: match } = await this.db
      .from('matches')
      .select('stage_id')
      .eq('id', matchId)
      .single();

    if (!match) {
      throw new Error('Match not found');
    }

    return await this.calculateStandings(match.stage_id);
  }

  /**
   * Calculate standings for all stages in a tournament
   */
  async calculateForTournament(tournamentId) {
    const { data: stages } = await this.db
      .from('stages')
      .select('id')
      .eq('tournament_id', tournamentId);

    if (!stages || stages.length === 0) {
      return [];
    }

    const allStandings = [];

    for (const stage of stages) {
      const standings = await this.calculateStandings(stage.id);
      allStandings.push(...standings);
    }

    return allStandings;
  }

  /**
   * Get final tournament rankings (from last stage)
   */
  async getFinalRankings(tournamentId) {
    // Get the last completed stage
    const { data: lastStage } = await this.db
      .from('stages')
      .select('id')
      .eq('tournament_id', tournamentId)
      .order('stage_order', { ascending: false })
      .limit(1)
      .single();

    if (!lastStage) {
      return [];
    }

    return await this.getByStage(lastStage.id);
  }
}

module.exports = StandingsService;
