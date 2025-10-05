const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

// Debug logging
console.log('Environment variables:', import.meta.env);
console.log('VITE_API_BASE_URL:', import.meta.env.VITE_API_BASE_URL);
console.log('Final API_BASE_URL:', API_BASE_URL);

class ApiService {
  constructor() {
    this.baseURL = API_BASE_URL;
    console.log('ApiService initialized with baseURL:', this.baseURL);
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}/api${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    console.log('Making API request to:', url);
    console.log('Request config:', config);

    try {
      const response = await fetch(url, config);
      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);
      
      const data = await response.json();
      console.log('Response data:', data);

      if (!response.ok) {
        throw new Error(data.error || `HTTP error! status: ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Tournament endpoints
  async getTournaments(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, value);
      }
    });
    
    const queryString = params.toString();
    return this.request(`/tournaments${queryString ? `?${queryString}` : ''}`);
  }

  async getTournament(id, include = 'basic') {
    return this.request(`/tournaments/${id}?include=${include}`);
  }

  async getTournamentState(id) {
    return this.request(`/tournaments/${id}/state`);
  }

  async getTournamentSummary(id) {
    return this.request(`/tournaments/${id}/summary`);
  }

  async createTournament(tournamentData) {
    return this.request('/tournaments', {
      method: 'POST',
      body: JSON.stringify(tournamentData),
    });
  }

  async updateTournament(id, tournamentData) {
    return this.request(`/tournaments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(tournamentData),
    });
  }

  async changeTournamentStatus(id, status) {
    return this.request(`/tournaments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async deleteTournament(id) {
    return this.request(`/tournaments/${id}`, {
      method: 'DELETE',
    });
  }

  async startTournament(id) {
    return this.request(`/tournaments/${id}/start`, {
      method: 'POST',
    });
  }

  async getTournamentParticipants(id) {
    return this.request(`/tournaments/${id}/participants`);
  }

  async registerParticipant(tournamentId, participantId, options = {}) {
    return this.request(`/tournaments/${tournamentId}/register`, {
      method: 'POST',
      body: JSON.stringify({
        participant_id: participantId,
        ...options,
      }),
    });
  }

  async unregisterParticipant(tournamentId, participantId) {
    return this.request(`/tournaments/${tournamentId}/unregister`, {
      method: 'POST',
      body: JSON.stringify({ participant_id: participantId }),
    });
  }

  async bulkCheckIn(tournamentId, participantIds) {
    return this.request(`/tournaments/${tournamentId}/checkin`, {
      method: 'POST',
      body: JSON.stringify({ participant_ids: participantIds }),
    });
  }

  async getTournamentStages(id) {
    return this.request(`/tournaments/${id}/stages`);
  }

  // Stage endpoints
  async getStageMatches(stageId) {
    return this.request(`/stages/${stageId}/matches`);
  }

  async getStageParticipants(stageId) {
    return this.request(`/stages/${stageId}/participants`);
  }

  async getStageStandings(stageId) {
    return this.request(`/stages/${stageId}/standings`);
  }

  // Match endpoints
  async getMatch(id) {
    return this.request(`/matches/${id}`);
  }

  async getMatchParticipants(matchId) {
    return this.request(`/matches/${matchId}/participants`);
  }

  async submitMatchResult(matchId, results) {
    return this.request(`/matches/${matchId}/results`, {
      method: 'POST',
      body: JSON.stringify({ results }),
    });
  }

  // Participant endpoints
  async getParticipants(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, value);
      }
    });
    
    const queryString = params.toString();
    return this.request(`/participants${queryString ? `?${queryString}` : ''}`);
  }

  async getParticipant(id) {
    return this.request(`/participants/${id}`);
  }

  async createParticipant(participantData) {
    return this.request('/participants', {
      method: 'POST',
      body: JSON.stringify(participantData),
    });
  }

  async updateParticipant(id, participantData) {
    return this.request(`/participants/${id}`, {
      method: 'PUT',
      body: JSON.stringify(participantData),
    });
  }

  async deleteParticipant(id) {
    return this.request(`/participants/${id}`, {
      method: 'DELETE',
    });
  }

  async getParticipantStats(id) {
    return this.request(`/participants/${id}/stats`);
  }

  async searchParticipants(query, limit = 20) {
    return this.request(`/participants/search?q=${encodeURIComponent(query)}&limit=${limit}`);
  }

  // Match endpoints
  async getMatch(id) {
    return this.request(`/matches/${id}`);
  }

  async getMatchParticipants(id) {
    return this.request(`/matches/${id}/participants`);
  }

  async submitMatchResult(id, results) {
    return this.request(`/matches/${id}/result`, {
      method: 'POST',
      body: JSON.stringify({ results }),
    });
  }

  async submitWinner(id, winnerStageParticipantId) {
    return this.request(`/matches/${id}/winner`, {
      method: 'POST',
      body: JSON.stringify({ winner_stage_participant_id: winnerStageParticipantId }),
    });
  }

  async recordForfeit(id, forfeitingStageParticipantId) {
    return this.request(`/matches/${id}/forfeit`, {
      method: 'POST',
      body: JSON.stringify({ forfeiting_stage_participant_id: forfeitingStageParticipantId }),
    });
  }

  async updateMatchStatus(id, status) {
    return this.request(`/matches/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async resetMatch(id) {
    return this.request(`/matches/${id}/reset`, {
      method: 'POST',
    });
  }

  async deleteMatch(id) {
    return this.request(`/matches/${id}`, {
      method: 'DELETE',
    });
  }

  // Stage endpoints
  async getStage(id) {
    return this.request(`/stages/${id}`);
  }

  async createStage(stageData) {
    return this.request('/stages', {
      method: 'POST',
      body: JSON.stringify(stageData),
    });
  }

  async startStage(id) {
    return this.request(`/stages/${id}/start`, {
      method: 'POST',
    });
  }

  async completeStage(id) {
    return this.request(`/stages/${id}/complete`, {
      method: 'POST',
    });
  }

  async getStageParticipants(id) {
    return this.request(`/stages/${id}/participants`);
  }

  async getStageMatches(id, filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, value);
      }
    });
    
    const queryString = params.toString();
    return this.request(`/stages/${id}/matches${queryString ? `?${queryString}` : ''}`);
  }

  async getStageStandings(id) {
    return this.request(`/stages/${id}/standings`);
  }

  async generateStageMatches(id) {
    return this.request(`/stages/${id}/generate-matches`, {
      method: 'POST',
    });
  }

  async deleteStage(id) {
    return this.request(`/stages/${id}`, {
      method: 'DELETE',
    });
  }
}

export const apiService = new ApiService();
export default apiService;
