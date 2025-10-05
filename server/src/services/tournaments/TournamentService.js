/**
 * Tournament Service
 *
 * Handles tournament CRUD operations and participant registration
 */

class TournamentService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Create a new tournament
   */
  async create(tournamentData) {
    const {
      name,
      game,
      tournament_type,
      start_date,
      end_date,
      max_participants,
      settings
    } = tournamentData;

    // Validate required fields
    if (!name || !name.trim()) {
      throw new Error('Tournament name is required');
    }

    if (!['SINGLE_STAGE', 'MULTI_STAGE'].includes(tournament_type)) {
      throw new Error('Invalid tournament type. Must be SINGLE_STAGE or MULTI_STAGE');
    }

    const { data, error } = await this.db
      .from('tournaments')
      .insert({
        name: name.trim(),
        game: game || null,
        tournament_type,
        status: 'DRAFT',
        start_date: start_date || null,
        end_date: end_date || null,
        max_participants: max_participants || null,
        settings: settings || {}
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create tournament: ${error.message}`);
    }

    return data;
  }

  /**
   * Get tournament by ID with related data
   */
  async getById(id, includeRelations = false) {
    let query = this.db
      .from('tournaments')
      .select('*')
      .eq('id', id);

    if (includeRelations) {
      query = this.db
        .from('tournaments')
        .select(`
          *,
          stages(*),
          tournament_participants(
            *,
            participant:participants(*)
          )
        `)
        .eq('id', id);
    }

    const { data, error } = await query.single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw new Error(`Failed to get tournament: ${error.message}`);
    }

    return data;
  }

  /**
   * Get all tournaments with optional filters
   */
  async getAll(filters = {}) {
    let query = this.db.from('tournaments').select('*');

    // Apply filters
    if (filters.status) {
      query = query.eq('status', filters.status);
    }

    if (filters.game) {
      query = query.eq('game', filters.game);
    }

    if (filters.tournament_type) {
      query = query.eq('tournament_type', filters.tournament_type);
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
      throw new Error(`Failed to get tournaments: ${error.message}`);
    }

    return data;
  }

  /**
   * Update tournament
   */
  async update(id, updates) {
    const allowedFields = [
      'name', 'game', 'status', 'start_date', 'end_date',
      'max_participants', 'settings'
    ];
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
      .from('tournaments')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update tournament: ${error.message}`);
    }

    return data;
  }

  /**
   * Delete tournament
   */
  async delete(id) {
    const { error } = await this.db
      .from('tournaments')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete tournament: ${error.message}`);
    }

    return { success: true };
  }

  /**
   * Register a participant to a tournament
   */
  async registerParticipant(tournamentId, participantId, options = {}) {
    // Check if tournament exists and is open for registration
    const tournament = await this.getById(tournamentId);

    if (!tournament) {
      throw new Error('Tournament not found');
    }

    if (!['DRAFT', 'REGISTRATION'].includes(tournament.status)) {
      throw new Error('Tournament is not open for registration');
    }

    // Check max participants
    if (tournament.max_participants) {
      const { count } = await this.db
        .from('tournament_participants')
        .select('*', { count: 'exact', head: true })
        .eq('tournament_id', tournamentId);

      if (count >= tournament.max_participants) {
        throw new Error('Tournament is full');
      }
    }

    // Get participant to determine type
    const { data: participant, error: partError } = await this.db
      .from('participants')
      .select('type')
      .eq('id', participantId)
      .single();

    if (partError) {
      throw new Error('Participant not found');
    }

    // Register participant
    const { data, error } = await this.db
      .from('tournament_participants')
      .insert({
        tournament_id: tournamentId,
        participant_id: participantId,
        participant_type: participant.type,
        seed: options.seed || null,
        status: 'REGISTERED',
        metadata: options.metadata || {}
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') { // Unique constraint violation
        throw new Error('Participant already registered');
      }
      throw new Error(`Failed to register participant: ${error.message}`);
    }

    return data;
  }

  /**
   * Unregister a participant from a tournament
   */
  async unregisterParticipant(tournamentId, participantId) {
    const { error } = await this.db
      .from('tournament_participants')
      .delete()
      .eq('tournament_id', tournamentId)
      .eq('participant_id', participantId);

    if (error) {
      throw new Error(`Failed to unregister participant: ${error.message}`);
    }

    return { success: true };
  }

  /**
   * Get all participants in a tournament
   */
  async getParticipants(tournamentId) {
    const { data, error } = await this.db
      .from('tournament_participants')
      .select(`
        *,
        participant:participants(*)
      `)
      .eq('tournament_id', tournamentId)
      .order('seed', { ascending: true, nullsFirst: false })
      .order('registration_date', { ascending: true });

    if (error) {
      throw new Error(`Failed to get tournament participants: ${error.message}`);
    }

    return data;
  }

  /**
   * Update participant status (check-in, etc.)
   */
  async updateParticipantStatus(tournamentId, participantId, status) {
    const validStatuses = ['REGISTERED', 'CHECKED_IN', 'ACTIVE', 'ELIMINATED', 'WITHDRAWN'];

    if (!validStatuses.includes(status)) {
      throw new Error('Invalid participant status');
    }

    const { data, error } = await this.db
      .from('tournament_participants')
      .update({ status })
      .eq('tournament_id', tournamentId)
      .eq('participant_id', participantId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update participant status: ${error.message}`);
    }

    return data;
  }

  /**
   * Bulk check-in participants
   */
  async bulkCheckIn(tournamentId, participantIds) {
    const { data, error } = await this.db
      .from('tournament_participants')
      .update({ status: 'CHECKED_IN' })
      .eq('tournament_id', tournamentId)
      .in('participant_id', participantIds)
      .select();

    if (error) {
      throw new Error(`Failed to bulk check-in: ${error.message}`);
    }

    return data;
  }

  /**
   * Change tournament status
   */
  async changeStatus(tournamentId, newStatus) {
    const validStatuses = ['DRAFT', 'REGISTRATION', 'ACTIVE', 'COMPLETED', 'CANCELLED'];

    if (!validStatuses.includes(newStatus)) {
      throw new Error('Invalid tournament status');
    }

    return await this.update(tournamentId, { status: newStatus });
  }

  /**
   * Get tournament summary/stats
   */
  async getSummary(tournamentId) {
    const tournament = await this.getById(tournamentId);

    if (!tournament) {
      throw new Error('Tournament not found');
    }

    // Get participant counts
    const { data: participants } = await this.db
      .from('tournament_participants')
      .select('status')
      .eq('tournament_id', tournamentId);

    // Get stage counts
    const { data: stages } = await this.db
      .from('stages')
      .select('status')
      .eq('tournament_id', tournamentId);

    // Get match counts
    const { data: matches } = await this.db
      .from('matches')
      .select('status, stage_id')
      .in('stage_id', stages?.map(s => s.id) || []);

    const summary = {
      tournament,
      participants: {
        total: participants?.length || 0,
        registered: participants?.filter(p => p.status === 'REGISTERED').length || 0,
        checked_in: participants?.filter(p => p.status === 'CHECKED_IN').length || 0,
        active: participants?.filter(p => p.status === 'ACTIVE').length || 0,
        eliminated: participants?.filter(p => p.status === 'ELIMINATED').length || 0,
        withdrawn: participants?.filter(p => p.status === 'WITHDRAWN').length || 0
      },
      stages: {
        total: stages?.length || 0,
        pending: stages?.filter(s => s.status === 'PENDING').length || 0,
        active: stages?.filter(s => s.status === 'ACTIVE').length || 0,
        completed: stages?.filter(s => s.status === 'COMPLETED').length || 0
      },
      matches: {
        total: matches?.length || 0,
        scheduled: matches?.filter(m => m.status === 'SCHEDULED').length || 0,
        in_progress: matches?.filter(m => m.status === 'IN_PROGRESS').length || 0,
        completed: matches?.filter(m => m.status === 'COMPLETED').length || 0
      }
    };

    return summary;
  }
}

module.exports = TournamentService;
