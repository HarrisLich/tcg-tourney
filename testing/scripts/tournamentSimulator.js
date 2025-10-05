/**
 * Tournament Simulator
 *
 * Simulates complete tournament execution from start to finish
 * including match generation, results, and standings
 */

const { v4: uuidv4 } = require('uuid');
const { random } = require('./dataGenerator');

/**
 * Simulate a single match result
 */
function simulateMatchResult(participants, formatType, settings = {}) {
  const matchParticipants = [];

  switch (formatType) {
    case 'SINGLE_ELIM':
    case 'DOUBLE_ELIM':
    case 'ROUND_ROBIN':
    case 'SWISS':
      // 1v1 match
      const winner = random.int(0, 1);
      matchParticipants.push({
        id: uuidv4(),
        stage_participant_id: participants[0].id,
        slot_position: 1,
        placement: winner === 0 ? 1 : 2,
        score: random.int(2, 3),
        result: winner === 0 ? 'WIN' : 'LOSS',
        points_earned: winner === 0 ? 3 : 0
      });
      matchParticipants.push({
        id: uuidv4(),
        stage_participant_id: participants[1].id,
        slot_position: 2,
        placement: winner === 1 ? 1 : 2,
        score: random.int(0, 1),
        result: winner === 1 ? 'WIN' : 'LOSS',
        points_earned: winner === 1 ? 3 : 0
      });
      break;

    case 'FREE_FOR_ALL':
    case 'GRAND_PRIX':
    case 'SINGLE_RACE':
      // Multi-player race/FFA - randomize placements
      const placements = [...Array(participants.length).keys()].map(i => i + 1);
      shuffleArray(placements);

      const pointsDistribution = settings.points_distribution || [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

      participants.forEach((p, index) => {
        const placement = placements[index];
        matchParticipants.push({
          id: uuidv4(),
          stage_participant_id: p.id,
          slot_position: index + 1,
          placement,
          score: null,
          result: placement === 1 ? 'WIN' : null,
          points_earned: pointsDistribution[placement - 1] || 0
        });
      });
      break;

    case 'TIME_TRIAL':
      // Generate random times
      participants.forEach((p, index) => {
        const baseTime = 60 + random.int(0, 120);
        matchParticipants.push({
          id: uuidv4(),
          stage_participant_id: p.id,
          slot_position: index + 1,
          placement: null, // Calculated after all times are in
          score: null,
          time: baseTime + Math.random() * 10,
          result: null,
          points_earned: 0
        });
      });

      // Sort by time and assign placements
      matchParticipants.sort((a, b) => a.time - b.time);
      matchParticipants.forEach((mp, index) => {
        mp.placement = index + 1;
        mp.result = index === 0 ? 'WIN' : null;
      });
      break;

    default:
      // Default 1v1
      const defWinner = random.int(0, 1);
      matchParticipants.push({
        id: uuidv4(),
        stage_participant_id: participants[0].id,
        slot_position: 1,
        placement: defWinner === 0 ? 1 : 2,
        result: defWinner === 0 ? 'WIN' : 'LOSS',
        points_earned: defWinner === 0 ? 3 : 0
      });
      matchParticipants.push({
        id: uuidv4(),
        stage_participant_id: participants[1].id,
        slot_position: 2,
        placement: defWinner === 1 ? 1 : 2,
        result: defWinner === 1 ? 'WIN' : 'LOSS',
        points_earned: defWinner === 1 ? 3 : 0
      });
  }

  return matchParticipants;
}

/**
 * Simulate Single Elimination bracket
 */
function simulateSingleElimination(stageParticipants, stage) {
  const matches = [];
  const matchParticipants = [];
  let activePlayers = [...stageParticipants];
  let roundNumber = 1;

  while (activePlayers.length > 1) {
    const roundMatches = [];

    for (let i = 0; i < activePlayers.length; i += 2) {
      const match = {
        id: uuidv4(),
        stage_id: stage.id,
        group_id: null,
        match_type: activePlayers.length === 2 ? 'WINNERS_FINAL' : 'STANDARD',
        round_number: roundNumber,
        match_number: Math.floor(i / 2) + 1,
        scheduled_time: null,
        status: 'COMPLETED',
        next_match_winner: null,
        next_match_loser: null,
        settings: stage.settings,
        completed_at: new Date().toISOString()
      };

      const participants = [activePlayers[i], activePlayers[i + 1]];
      const results = simulateMatchResult(participants, stage.format_type, stage.settings);

      matches.push(match);
      matchParticipants.push(...results.map(r => ({ ...r, match_id: match.id })));
      roundMatches.push({
        match,
        winner: participants[results[0].result === 'WIN' ? 0 : 1]
      });
    }

    activePlayers = roundMatches.map(rm => rm.winner);
    roundNumber++;
  }

  return { matches, matchParticipants, winner: activePlayers[0] };
}

/**
 * Simulate Double Elimination bracket
 */
function simulateDoubleElimination(stageParticipants, stage) {
  const matches = [];
  const matchParticipants = [];
  let winnersPlayers = [...stageParticipants];
  let losersPlayers = [];
  let roundNumber = 1;

  // Winners bracket
  while (winnersPlayers.length > 1) {
    for (let i = 0; i < winnersPlayers.length; i += 2) {
      const match = {
        id: uuidv4(),
        stage_id: stage.id,
        group_id: null,
        match_type: winnersPlayers.length === 2 ? 'WINNERS_FINAL' : 'STANDARD',
        round_number: roundNumber,
        match_number: Math.floor(i / 2) + 1,
        scheduled_time: null,
        status: 'COMPLETED',
        settings: stage.settings,
        completed_at: new Date().toISOString()
      };

      const participants = [winnersPlayers[i], winnersPlayers[i + 1]];
      const results = simulateMatchResult(participants, stage.format_type, stage.settings);

      matches.push(match);
      matchParticipants.push(...results.map(r => ({ ...r, match_id: match.id })));

      // Loser goes to losers bracket
      losersPlayers.push(participants[results[0].result === 'LOSS' ? 0 : 1]);
      winnersPlayers[i] = participants[results[0].result === 'WIN' ? 0 : 1];
    }

    winnersPlayers = winnersPlayers.filter((_, i) => i % 2 === 0);
    roundNumber++;
  }

  // Simplified losers bracket (just simulate final matches)
  while (losersPlayers.length > 1) {
    const winnersFromRound = [];
    for (let i = 0; i < Math.min(losersPlayers.length, 4); i += 2) {
      if (i + 1 < losersPlayers.length) {
        const match = {
          id: uuidv4(),
          stage_id: stage.id,
          match_type: 'LOSERS_BRACKET',
          round_number: roundNumber,
          match_number: Math.floor(i / 2) + 1,
          status: 'COMPLETED',
          settings: stage.settings,
          completed_at: new Date().toISOString()
        };

        const participants = [losersPlayers[i], losersPlayers[i + 1]];
        const results = simulateMatchResult(participants, stage.format_type, stage.settings);

        matches.push(match);
        matchParticipants.push(...results.map(r => ({ ...r, match_id: match.id })));
        winnersFromRound.push(participants[results[0].result === 'WIN' ? 0 : 1]);
      }
    }
    losersPlayers = winnersFromRound;
    roundNumber++;
  }

  // Grand final
  const grandFinal = {
    id: uuidv4(),
    stage_id: stage.id,
    match_type: 'GRAND_FINAL',
    round_number: roundNumber,
    match_number: 1,
    status: 'COMPLETED',
    settings: stage.settings,
    completed_at: new Date().toISOString()
  };

  const finalParticipants = [winnersPlayers[0], losersPlayers[0]];
  const finalResults = simulateMatchResult(finalParticipants, stage.format_type, stage.settings);

  matches.push(grandFinal);
  matchParticipants.push(...finalResults.map(r => ({ ...r, match_id: grandFinal.id })));

  const winner = finalParticipants[finalResults[0].result === 'WIN' ? 0 : 1];

  return { matches, matchParticipants, winner };
}

/**
 * Simulate Round Robin
 */
function simulateRoundRobin(stageParticipants, stage) {
  const matches = [];
  const matchParticipants = [];
  let roundNumber = 1;
  let matchNumber = 1;

  // Every participant plays every other participant
  for (let i = 0; i < stageParticipants.length; i++) {
    for (let j = i + 1; j < stageParticipants.length; j++) {
      const match = {
        id: uuidv4(),
        stage_id: stage.id,
        group_id: null,
        match_type: 'STANDARD',
        round_number: roundNumber,
        match_number: matchNumber++,
        status: 'COMPLETED',
        settings: stage.settings,
        completed_at: new Date().toISOString()
      };

      const participants = [stageParticipants[i], stageParticipants[j]];
      const results = simulateMatchResult(participants, stage.format_type, stage.settings);

      matches.push(match);
      matchParticipants.push(...results.map(r => ({ ...r, match_id: match.id })));
    }
  }

  return { matches, matchParticipants };
}

/**
 * Simulate Swiss rounds
 */
function simulateSwiss(stageParticipants, stage) {
  const matches = [];
  const matchParticipants = [];
  const rounds = stage.settings.rounds || 5;

  for (let round = 1; round <= rounds; round++) {
    // Pair participants (simplified - just pair sequentially)
    const shuffled = [...stageParticipants];
    if (round > 1) shuffleArray(shuffled);

    for (let i = 0; i < shuffled.length; i += 2) {
      if (i + 1 < shuffled.length) {
        const match = {
          id: uuidv4(),
          stage_id: stage.id,
          match_type: 'STANDARD',
          round_number: round,
          match_number: Math.floor(i / 2) + 1,
          status: 'COMPLETED',
          pairing_method: 'SWISS',
          settings: stage.settings,
          completed_at: new Date().toISOString()
        };

        const participants = [shuffled[i], shuffled[i + 1]];
        const results = simulateMatchResult(participants, stage.format_type, stage.settings);

        matches.push(match);
        matchParticipants.push(...results.map(r => ({ ...r, match_id: match.id })));
      }
    }
  }

  return { matches, matchParticipants };
}

/**
 * Simulate Grand Prix / Multi-race format
 */
function simulateGrandPrix(stageParticipants, stage) {
  const matches = [];
  const matchParticipants = [];
  const totalRounds = stage.settings.total_rounds || 5;
  const playersPerMatch = stage.settings.players_per_match || stageParticipants.length;

  for (let round = 1; round <= totalRounds; round++) {
    const match = {
      id: uuidv4(),
      stage_id: stage.id,
      match_type: 'STANDARD',
      round_number: round,
      match_number: 1,
      status: 'COMPLETED',
      settings: stage.settings,
      completed_at: new Date().toISOString()
    };

    // All participants in the race
    const results = simulateMatchResult(stageParticipants, stage.format_type, stage.settings);

    matches.push(match);
    matchParticipants.push(...results.map(r => ({ ...r, match_id: match.id })));
  }

  return { matches, matchParticipants };
}

/**
 * Calculate standings from match results
 */
function calculateStandings(stageParticipants, matchParticipants, stage) {
  const standings = [];
  const stats = {};

  // Initialize stats
  stageParticipants.forEach(sp => {
    stats[sp.id] = {
      matches_played: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      total_points: 0,
      game_win_percentage: 0
    };
  });

  // Calculate from match results
  matchParticipants.forEach(mp => {
    const stat = stats[mp.stage_participant_id];
    if (!stat) return;

    stat.matches_played++;
    if (mp.result === 'WIN') stat.wins++;
    if (mp.result === 'LOSS') stat.losses++;
    if (mp.result === 'DRAW') stat.draws++;
    stat.total_points += mp.points_earned || 0;
  });

  // Create standings
  Object.keys(stats).forEach(spId => {
    const stat = stats[spId];
    stat.game_win_percentage = stat.matches_played > 0
      ? (stat.wins / stat.matches_played) * 100
      : 0;

    standings.push({
      id: uuidv4(),
      stage_id: stage.id,
      group_id: null,
      stage_participant_id: spId,
      rank: 0, // Will be calculated
      ...stat,
      is_advancing: false,
      updated_at: new Date().toISOString()
    });
  });

  // Sort and assign ranks
  standings.sort((a, b) => {
    if (b.total_points !== a.total_points) return b.total_points - a.total_points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return b.game_win_percentage - a.game_win_percentage;
  });

  standings.forEach((s, index) => {
    s.rank = index + 1;
    // Top 50% advance (simplified)
    s.is_advancing = index < standings.length / 2;
  });

  return standings;
}

/**
 * Simulate complete stage
 */
function simulateStage(stage, stageParticipants) {
  let result = {};

  switch (stage.format_type) {
    case 'SINGLE_ELIM':
      result = simulateSingleElimination(stageParticipants, stage);
      break;

    case 'DOUBLE_ELIM':
      result = simulateDoubleElimination(stageParticipants, stage);
      break;

    case 'ROUND_ROBIN':
      result = simulateRoundRobin(stageParticipants, stage);
      break;

    case 'SWISS':
      result = simulateSwiss(stageParticipants, stage);
      break;

    case 'GRAND_PRIX':
    case 'FREE_FOR_ALL':
      result = simulateGrandPrix(stageParticipants, stage);
      break;

    default:
      result = simulateRoundRobin(stageParticipants, stage);
  }

  // Calculate standings
  const standings = calculateStandings(stageParticipants, result.matchParticipants, stage);

  return {
    ...result,
    standings
  };
}

/**
 * Simulate complete tournament
 */
function simulateCompleteTournament(tournamentData) {
  const { tournament, stages, tournamentParticipants, participants } = tournamentData;

  const allMatches = [];
  const allMatchParticipants = [];
  const allStandings = [];
  const stageResults = [];

  let currentParticipants = tournamentParticipants;

  stages.forEach((stage, stageIndex) => {
    // Create stage participants
    const stageParticipants = currentParticipants.map(tp => ({
      id: uuidv4(),
      stage_id: stage.id,
      group_id: null,
      tournament_participant_id: tp.id,
      current_bracket: 'WINNERS',
      is_eliminated: false,
      elimination_round: null
    }));

    // Simulate the stage
    const stageResult = simulateStage(stage, stageParticipants);

    allMatches.push(...stageResult.matches);
    allMatchParticipants.push(...stageResult.matchParticipants);
    allStandings.push(...stageResult.standings);

    stageResults.push({
      stage,
      stageParticipants,
      ...stageResult
    });

    // If multi-stage, advance top performers to next stage
    if (stageIndex < stages.length - 1 && stage.advancement_rule) {
      const advancingCount = stage.advancement_rule.value;
      const topStandings = stageResult.standings
        .sort((a, b) => a.rank - b.rank)
        .slice(0, advancingCount);

      const advancingSpIds = new Set(topStandings.map(s => s.stage_participant_id));
      const advancingSp = stageParticipants.filter(sp => advancingSpIds.has(sp.id));

      currentParticipants = advancingSp.map(sp =>
        currentParticipants.find(tp => tp.id === sp.tournament_participant_id)
      ).filter(Boolean);
    }
  });

  return {
    tournament: {
      ...tournament,
      status: 'COMPLETED'
    },
    stages,
    participants,
    tournamentParticipants,
    stageResults,
    matches: allMatches,
    matchParticipants: allMatchParticipants,
    standings: allStandings,
    summary: {
      total_matches: allMatches.length,
      total_participants: tournamentParticipants.length,
      stages_completed: stages.length,
      winner: allStandings.length > 0
        ? participants.find(p =>
          tournamentParticipants.find(tp =>
            tp.participant_id === p.id &&
            stageResults[stageResults.length - 1].stageParticipants.find(sp =>
              sp.tournament_participant_id === tp.id &&
              allStandings.find(s => s.stage_participant_id === sp.id && s.rank === 1)
            )
          )
        )
        : null
    }
  };
}

/**
 * Utility: Shuffle array
 */
function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

module.exports = {
  simulateMatchResult,
  simulateStage,
  simulateCompleteTournament
};
