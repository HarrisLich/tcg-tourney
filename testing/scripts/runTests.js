#!/usr/bin/env node

/**
 * Test Runner
 *
 * Generates mock tournament data and simulates complete tournaments
 * Outputs results to JSON files for database logic testing
 */

const fs = require('fs');
const path = require('path');
const {
  generateTestScenarios,
  generateTournamentSet,
  generateCompleteTournament
} = require('./dataGenerator');
const { simulateCompleteTournament } = require('./tournamentSimulator');

// Output directories
const OUTPUT_DIR = path.join(__dirname, '..', 'output');
const MOCKDATA_DIR = path.join(__dirname, '..', 'mockdata');

// Ensure directories exist
[OUTPUT_DIR, MOCKDATA_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

/**
 * Save data to JSON file
 */
function saveToFile(filename, data, dir = OUTPUT_DIR) {
  const filepath = path.join(dir, filename);
  fs.writeFileSync(filepath, JSON.stringify(data, null, 2));
  console.log(`✓ Saved: ${filename}`);
  return filepath;
}

/**
 * Generate test scenario data (without simulation)
 */
function generateMockData() {
  console.log('\n📦 Generating Mock Data...\n');

  // Test scenarios
  const scenarios = generateTestScenarios();
  saveToFile('test-scenarios.json', scenarios, MOCKDATA_DIR);

  // Random tournament set
  const tournamentSet = generateTournamentSet(10);
  saveToFile('tournament-set.json', tournamentSet, MOCKDATA_DIR);

  // Specific tournament types
  const singleElim8 = generateCompleteTournament({
    participantCount: 8,
    participantType: 'INDIVIDUAL',
    isMultiStage: false,
    formatType: 'SINGLE_ELIM'
  });
  saveToFile('single-elim-8.json', singleElim8, MOCKDATA_DIR);

  const doubleElim16 = generateCompleteTournament({
    participantCount: 16,
    participantType: 'INDIVIDUAL',
    isMultiStage: false,
    formatType: 'DOUBLE_ELIM'
  });
  saveToFile('double-elim-16.json', doubleElim16, MOCKDATA_DIR);

  const swiss32 = generateCompleteTournament({
    participantCount: 32,
    participantType: 'INDIVIDUAL',
    isMultiStage: false,
    formatType: 'SWISS'
  });
  saveToFile('swiss-32.json', swiss32, MOCKDATA_DIR);

  const roundRobin12 = generateCompleteTournament({
    participantCount: 12,
    participantType: 'TEAM',
    isMultiStage: false,
    formatType: 'ROUND_ROBIN'
  });
  saveToFile('round-robin-12.json', roundRobin12, MOCKDATA_DIR);

  const grandPrix24 = generateCompleteTournament({
    participantCount: 24,
    participantType: 'INDIVIDUAL',
    isMultiStage: false,
    formatType: 'GRAND_PRIX'
  });
  saveToFile('grand-prix-24.json', grandPrix24, MOCKDATA_DIR);

  const multiStage32 = generateCompleteTournament({
    participantCount: 32,
    participantType: 'INDIVIDUAL',
    isMultiStage: true
  });
  saveToFile('multi-stage-32.json', multiStage32, MOCKDATA_DIR);

  console.log('\n✅ Mock data generation complete!\n');
}

/**
 * Run complete tournament simulations
 */
function runSimulations() {
  console.log('\n🎮 Running Tournament Simulations...\n');

  const simulations = [];

  // Scenario 1: Single Elimination (8 players)
  console.log('Simulating: Single Elimination (8 players)');
  const sim1 = generateCompleteTournament({
    participantCount: 8,
    participantType: 'INDIVIDUAL',
    isMultiStage: false,
    formatType: 'SINGLE_ELIM'
  });
  const result1 = simulateCompleteTournament(sim1);
  saveToFile('simulation-single-elim-8.json', result1);
  simulations.push({ name: 'Single Elim 8', result: result1 });

  // Scenario 2: Double Elimination (16 players)
  console.log('Simulating: Double Elimination (16 players)');
  const sim2 = generateCompleteTournament({
    participantCount: 16,
    participantType: 'INDIVIDUAL',
    isMultiStage: false,
    formatType: 'DOUBLE_ELIM'
  });
  const result2 = simulateCompleteTournament(sim2);
  saveToFile('simulation-double-elim-16.json', result2);
  simulations.push({ name: 'Double Elim 16', result: result2 });

  // Scenario 3: Swiss (32 players)
  console.log('Simulating: Swiss (32 players)');
  const sim3 = generateCompleteTournament({
    participantCount: 32,
    participantType: 'INDIVIDUAL',
    isMultiStage: false,
    formatType: 'SWISS'
  });
  const result3 = simulateCompleteTournament(sim3);
  saveToFile('simulation-swiss-32.json', result3);
  simulations.push({ name: 'Swiss 32', result: result3 });

  // Scenario 4: Round Robin (12 players)
  console.log('Simulating: Round Robin (12 teams)');
  const sim4 = generateCompleteTournament({
    participantCount: 12,
    participantType: 'TEAM',
    isMultiStage: false,
    formatType: 'ROUND_ROBIN'
  });
  const result4 = simulateCompleteTournament(sim4);
  saveToFile('simulation-round-robin-12.json', result4);
  simulations.push({ name: 'Round Robin 12', result: result4 });

  // Scenario 5: Grand Prix (24 players)
  console.log('Simulating: Grand Prix (24 players)');
  const sim5 = generateCompleteTournament({
    participantCount: 24,
    participantType: 'INDIVIDUAL',
    isMultiStage: false,
    formatType: 'GRAND_PRIX'
  });
  const result5 = simulateCompleteTournament(sim5);
  saveToFile('simulation-grand-prix-24.json', result5);
  simulations.push({ name: 'Grand Prix 24', result: result5 });

  // Scenario 6: Multi-Stage Tournament (32 players)
  console.log('Simulating: Multi-Stage Tournament (32 players)');
  const sim6 = generateCompleteTournament({
    participantCount: 32,
    participantType: 'INDIVIDUAL',
    isMultiStage: true
  });
  const result6 = simulateCompleteTournament(sim6);
  saveToFile('simulation-multi-stage-32.json', result6);
  simulations.push({ name: 'Multi-Stage 32', result: result6 });

  console.log('\n✅ All simulations complete!\n');

  // Print summary
  console.log('═══════════════════════════════════════════════════════');
  console.log('                  SIMULATION SUMMARY                   ');
  console.log('═══════════════════════════════════════════════════════\n');

  simulations.forEach(({ name, result }) => {
    console.log(`${name}:`);
    console.log(`  Tournament: ${result.tournament.name}`);
    console.log(`  Format: ${result.tournament.tournament_type}`);
    console.log(`  Participants: ${result.summary.total_participants}`);
    console.log(`  Matches Played: ${result.summary.total_matches}`);
    console.log(`  Stages: ${result.summary.stages_completed}`);
    if (result.summary.winner) {
      console.log(`  Winner: ${result.summary.winner.name}`);
    }
    console.log('');
  });

  console.log('═══════════════════════════════════════════════════════\n');

  // Save summary
  const summary = simulations.map(({ name, result }) => ({
    scenario: name,
    tournament_name: result.tournament.name,
    tournament_type: result.tournament.tournament_type,
    participants: result.summary.total_participants,
    matches: result.summary.total_matches,
    stages: result.summary.stages_completed,
    winner: result.summary.winner?.name || null,
    formats: result.stages.map(s => s.format_type)
  }));

  saveToFile('simulation-summary.json', summary);
}

/**
 * Main execution
 */
function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'all';

  console.log('╔═══════════════════════════════════════════════════════╗');
  console.log('║         TCG TOURNEY - TEST DATA GENERATOR            ║');
  console.log('╚═══════════════════════════════════════════════════════╝');

  switch (command) {
    case 'mockdata':
      generateMockData();
      break;

    case 'simulate':
      runSimulations();
      break;

    case 'all':
      generateMockData();
      runSimulations();
      break;

    default:
      console.log('\nUsage: node runTests.js [command]\n');
      console.log('Commands:');
      console.log('  mockdata  - Generate mock tournament data only');
      console.log('  simulate  - Run tournament simulations only');
      console.log('  all       - Generate mockdata and run simulations (default)\n');
  }

  console.log('Output files location:');
  console.log(`  Mock Data: ${MOCKDATA_DIR}`);
  console.log(`  Simulations: ${OUTPUT_DIR}\n`);
}

// Run if executed directly
if (require.main === module) {
  main();
}

module.exports = {
  generateMockData,
  runSimulations
};
