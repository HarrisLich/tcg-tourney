/**
 * Tournament Orchestrator
 *
 * High-level service that coordinates all tournament operations
 * Manages the complete lifecycle from creation to completion
 */

const ParticipantService = require('../participants/ParticipantService');
const TournamentService = require('./TournamentService');
const StageService = require('../stages/StageService');
const MatchService = require('../matches/MatchService');
const MatchGenerationService = require('../matches/MatchGenerationService');
const StandingsService = require('../standings/StandingsService');

class TournamentOrchestrator {
  constructor(db) {
    this.db = db;

    // Initialize all services
    this.participantService = new ParticipantService(db);
    this.tournamentService = new TournamentService(db);
    this.stageService = new StageService(db);
    this.matchService = new MatchService(db);
    this.matchGenerationService = new MatchGenerationService(db);
    this.standingsService = new StandingsService(db);
  }

  /**
   * Create a complete tournament with stages
   */
  async createTournament(tournamentData) {
    const { stages, ...tournamentInfo } = tournamentData;

    // Create tournament
    const tournament = await this.tournamentService.create(tournamentInfo);

    // Create stages if provided
    const createdStages = [];
    if (stages && Array.isArray(stages)) {
      for (const stageData of stages) {
        const stage = await this.stageService.create({
          tournament_id: tournament.id,
          ...stageData
        });
        createdStages.push(stage);
      }
    }

    return {
      tournament,
      stages: createdStages
    };
  }

  /**
   * Start tournament - open registration
   */
  async openRegistration(tournamentId) {
    return await this.tournamentService.changeStatus(tournamentId, 'REGISTRATION');
  }

  /**
   * Close registration and prepare for tournament start
   */
  async closeRegistration(tournamentId) {
    return await this.tournamentService.changeStatus(tournamentId, 'ACTIVE');
  }

  /**
   * Initialize and start the first stage
   */
  async startTournament(tournamentId) {
    // Get tournament
    const tournament = await this.tournamentService.getById(tournamentId);

    if (!tournament) {
      throw new Error('Tournament not found');
    }

    // Get first stage
    const stages = await this.stageService.getByTournament(tournamentId);

    if (!stages || stages.length === 0) {
      throw new Error('No stages found for tournament');
    }

    const firstStage = stages[0];

    // Initialize stage with all participants
    await this.stageService.initializeWithAllParticipants(firstStage.id);

    // Generate matches
    await this.matchGenerationService.generateMatches(firstStage.id);

    // Get stage participants and assign to first round matches
    const stageParticipants = await this.stageService.getParticipants(firstStage.id);
    const matches = await this.matchService.getByStage(firstStage.id, { round_number: 1 });

    // Assign participants to matches (simple sequential pairing)
    let participantIndex = 0;
    for (const match of matches) {
      const matchParticipants = [];

      // For 1v1 matches
      if (participantIndex < stageParticipants.length) {
        matchParticipants.push(stageParticipants[participantIndex++].id);
      }
      if (participantIndex < stageParticipants.length) {
        matchParticipants.push(stageParticipants[participantIndex++].id);
      }

      if (matchParticipants.length > 0) {
        await this.matchService.assignParticipants(match.id, matchParticipants);
      }
    }

    // Start the stage
    await this.stageService.start(firstStage.id);

    // Update tournament status
    await this.tournamentService.changeStatus(tournamentId, 'ACTIVE');

    return {
      tournament,
      stage: firstStage,
      matches: matches.length
    };
  }

  /**
   * Submit match result and update standings
   */
  async submitMatchResult(matchId, results) {
    // Submit result
    const matchParticipants = await this.matchService.submitResult(matchId, results);

    // Recalculate standings
    const standings = await this.standingsService.recalculateAfterMatch(matchId);

    return {
      matchParticipants,
      standings
    };
  }

  /**
   * Complete a stage and advance to next stage if applicable
   */
  async completeStage(stageId) {
    const stage = await this.stageService.getById(stageId);

    if (!stage) {
      throw new Error('Stage not found');
    }

    // Calculate final standings
    await this.standingsService.calculateStandings(stageId);

    // Complete the stage
    await this.stageService.complete(stageId);

    // Check if there's a next stage
    const allStages = await this.stageService.getByTournament(stage.tournament_id);
    const currentStageIndex = allStages.findIndex(s => s.id === stageId);

    if (currentStageIndex < allStages.length - 1) {
      // There's a next stage
      const nextStage = allStages[currentStageIndex + 1];

      // Get advancing participants
      const advancingParticipants = await this.stageService.getAdvancingParticipants(stageId);

      if (advancingParticipants.length > 0) {
        // Add to next stage
        const tpIds = advancingParticipants.map(sp => sp.tournament_participant_id);
        await this.stageService.addParticipants(nextStage.id, tpIds);

        // Generate matches for next stage
        await this.matchGenerationService.generateMatches(nextStage.id);

        // Assign participants to matches
        const nextStageParticipants = await this.stageService.getParticipants(nextStage.id);
        const nextMatches = await this.matchService.getByStage(nextStage.id, { round_number: 1 });

        let participantIndex = 0;
        for (const match of nextMatches) {
          const matchParticipants = [];

          if (participantIndex < nextStageParticipants.length) {
            matchParticipants.push(nextStageParticipants[participantIndex++].id);
          }
          if (participantIndex < nextStageParticipants.length) {
            matchParticipants.push(nextStageParticipants[participantIndex++].id);
          }

          if (matchParticipants.length > 0) {
            await this.matchService.assignParticipants(match.id, matchParticipants);
          }
        }

        // Start next stage
        await this.stageService.start(nextStage.id);

        return {
          completed_stage: stage,
          next_stage: nextStage,
          advancing_count: advancingParticipants.length
        };
      }
    }

    // No next stage - tournament is complete
    await this.tournamentService.changeStatus(stage.tournament_id, 'COMPLETED');

    return {
      completed_stage: stage,
      tournament_complete: true
    };
  }

  /**
   * Get complete tournament state
   */
  async getTournamentState(tournamentId) {
    const tournament = await this.tournamentService.getById(tournamentId, true);
    const stages = await this.stageService.getByTournament(tournamentId);
    const summary = await this.tournamentService.getSummary(tournamentId);

    const stageDetails = [];

    for (const stage of stages) {
      const matches = await this.matchService.getByStage(stage.id);
      const standings = await this.standingsService.getByStage(stage.id);

      stageDetails.push({
        stage,
        matches,
        standings
      });
    }

    return {
      tournament,
      stages: stageDetails,
      summary
    };
  }

  /**
   * Bulk import tournament data (from test data)
   */
  async importTournamentData(importData) {
    const { tournament, stages, participants, tournamentParticipants } = importData;

    // Create or get participants
    const createdParticipants = [];
    for (const participant of participants) {
      const created = await this.participantService.create(participant);
      createdParticipants.push(created);
    }

    // Create tournament
    const createdTournament = await this.tournamentService.create(tournament);

    // Create stages
    const createdStages = [];
    for (const stage of stages) {
      const created = await this.stageService.create({
        ...stage,
        tournament_id: createdTournament.id
      });
      createdStages.push(created);
    }

    // Register participants
    const participantMap = new Map();
    participants.forEach((p, index) => {
      participantMap.set(p.id, createdParticipants[index].id);
    });

    for (const tp of tournamentParticipants) {
      const realParticipantId = participantMap.get(tp.participant_id);
      if (realParticipantId) {
        await this.tournamentService.registerParticipant(
          createdTournament.id,
          realParticipantId,
          { seed: tp.seed }
        );
      }
    }

    return {
      tournament: createdTournament,
      stages: createdStages,
      participants: createdParticipants
    };
  }

  /**
   * Simulate complete tournament (for testing)
   */
  async simulateEntireTournament(importData) {
    // Import base data
    const imported = await this.importTournamentData(importData);

    // Start tournament
    await this.startTournament(imported.tournament.id);

    // Simulate all matches
    const stages = await this.stageService.getByTournament(imported.tournament.id);

    for (const stage of stages) {
      const matches = await this.matchService.getByStage(stage.id);

      for (const match of matches) {
        // Get match participants
        const matchParticipants = await this.matchService.getParticipants(match.id);

        if (matchParticipants.length > 0) {
          // Simulate random result
          const results = matchParticipants.map((mp, index) => ({
            stage_participant_id: mp.stage_participant_id,
            placement: index + 1,
            result: index === 0 ? 'WIN' : 'LOSS',
            points_earned: index === 0 ? 3 : 0
          }));

          await this.submitMatchResult(match.id, results);
        }
      }

      // Complete stage
      await this.completeStage(stage.id);
    }

    return await this.getTournamentState(imported.tournament.id);
  }

  // Service getters for direct access
  get participants() {
    return this.participantService;
  }

  get tournaments() {
    return this.tournamentService;
  }

  get stages() {
    return this.stageService;
  }

  get matches() {
    return this.matchService;
  }

  get standings() {
    return this.standingsService;
  }
}

module.exports = TournamentOrchestrator;
