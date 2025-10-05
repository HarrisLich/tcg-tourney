/**
 * Participant Service
 *
 * Handles all participant (players/teams) operations
 */

class ParticipantService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create a new participant
   */
  async create(participantData) {
    const { name, type, email, skill_rating, metadata } = participantData;

    // Validate type
    if (!['INDIVIDUAL', 'TEAM'].includes(type)) {
      throw new Error('Invalid participant type. Must be INDIVIDUAL or TEAM');
    }

    // Validate required fields
    if (!name || !name.trim()) {
      throw new Error('Participant name is required');
    }

    const { data, error } = await this.db
      .from('participants')
      .insert({
        name: name.trim(),
        type,
        email: email || null,
        skill_rating: skill_rating || null,
        metadata: metadata || {}
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create participant: ${error.message}`);
    }

    return data;
  }

  /**
   * Get participant by ID
   */
  async getById(id) {
    const { data, error } = await this.db
      .from('participants')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw new Error(`Failed to get participant: ${error.message}`);
    }

    return data;
  }

  /**
   * Get all participants with optional filters
   */
  async getAll(filters = {}) {
    let query = this.db.from('participants').select('*');

    // Apply filters
    if (filters.type) {
      query = query.eq('type', filters.type);
    }

    if (filters.search) {
      query = query.ilike('name', `%${filters.search}%`);
    }

    if (filters.limit) {
      query = query.limit(filters.limit);
    }

    if (filters.offset) {
      query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1);
    }

    // Ordering
    const orderBy = filters.orderBy || 'created_at';
    const orderDirection = filters.orderDirection || 'desc';
    query = query.order(orderBy, { ascending: orderDirection === 'asc' });

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to get participants: ${error.message}`);
    }

    return data;
  }

  /**
   * Update participant
   */
  async update(id, updates) {
    const allowedFields = ['name', 'email', 'skill_rating', 'metadata'];
    const updateData = {};

    // Filter to only allowed fields
    Object.keys(updates).forEach(key => {
      if (allowedFields.includes(key)) {
        updateData[key] = updates[key];
      }
    });

    if (Object.keys(updateData).length === 0) {
      throw new Error('No valid fields to update');
    }

    const { data, error } = await this.db
      .from('participants')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update participant: ${error.message}`);
    }

    return data;
  }

  /**
   * Delete participant
   */
  async delete(id) {
    const { error } = await this.db
      .from('participants')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete participant: ${error.message}`);
    }

    return { success: true };
  }

  /**
   * Get participant's tournament history
   */
  async getTournamentHistory(participantId) {
    const { data, error } = await this.db
      .from('tournament_participants')
      .select(`
        *,
        tournament:tournaments(*)
      `)
      .eq('participant_id', participantId)
      .order('registration_date', { ascending: false });

    if (error) {
      throw new Error(`Failed to get tournament history: ${error.message}`);
    }

    return data;
  }

  /**
   * Search participants by name
   */
  async search(searchTerm, limit = 20) {
    const { data, error } = await this.db
      .from('participants')
      .select('*')
      .ilike('name', `%${searchTerm}%`)
      .limit(limit);

    if (error) {
      throw new Error(`Failed to search participants: ${error.message}`);
    }

    return data;
  }

  /**
   * Bulk create participants
   */
  async bulkCreate(participantsArray) {
    const validatedParticipants = participantsArray.map(p => ({
      name: p.name.trim(),
      type: p.type,
      email: p.email || null,
      skill_rating: p.skill_rating || null,
      metadata: p.metadata || {}
    }));

    const { data, error } = await this.db
      .from('participants')
      .insert(validatedParticipants)
      .select();

    if (error) {
      throw new Error(`Failed to bulk create participants: ${error.message}`);
    }

    return data;
  }

  /**
   * Get participant statistics
   */
  async getStats(participantId) {
    // Get all tournament participations
    const { data: tournamentParticipations, error: tpError } = await this.db
      .from('tournament_participants')
      .select('id, tournament_id, status')
      .eq('participant_id', participantId);

    if (tpError) {
      throw new Error(`Failed to get participant stats: ${tpError.message}`);
    }

    const stats = {
      total_tournaments: tournamentParticipations.length,
      active_tournaments: tournamentParticipations.filter(tp =>
        ['REGISTERED', 'CHECKED_IN', 'ACTIVE'].includes(tp.status)
      ).length,
      completed_tournaments: tournamentParticipations.filter(tp =>
        tp.status === 'ELIMINATED'
      ).length,
      withdrawn_tournaments: tournamentParticipations.filter(tp =>
        tp.status === 'WITHDRAWN'
      ).length
    };

    return stats;
  }
}

module.exports = ParticipantService;
