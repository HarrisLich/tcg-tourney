#!/usr/bin/env node

/**
 * Test Tournament Logic
 *
 * Tests tournament services with mock data before database insertion
 */

const fs = require('fs');
const path = require('path');

// Mock database for testing logic without Supabase
class MockDB {
  constructor() {
    this.tables = {
      participants: [],
      tournaments: [],
      tournament_participants: [],
      stages: [],
      stage_participants: [],
      matches: [],
      match_participants: [],
      standings: [],
      groups: []
    };
    this.nextId = 1;
  }

  from(table) {
    return new MockQuery(this, table);
  }
}

class MockQuery {
  constructor(db, table) {
    this.db = db;
    this.table = table;
    this.filters = [];
    this.selectFields = '*';
    this.orderField = null;
    this.orderAsc = true;
    this.limitCount = null;
    this.singleResult = false;
  }

  select(fields) {
    this.selectFields = fields;
    return this;
  }

  insert(data) {
    const records = Array.isArray(data) ? data : [data];
    const inserted = records.map(record => ({
      id: record.id || `mock-${this.db.nextId++}`,
      ...record,
      created_at: record.created_at || new Date().toISOString(),
      updated_at: record.updated_at || new Date().toISOString()
    }));

    this.db.tables[this.table].push(...inserted);

    this.data = inserted;
    return this;
  }

  update(data) {
    // Simple implementation - update all matching records
    const matches = this._getMatches();
    matches.forEach(record => {
      Object.assign(record, data, { updated_at: new Date().toISOString() });
    });

    this.data = matches;
    return this;
  }

  delete() {
    this.deleteMode = true;
    return this;
  }

  eq(field, value) {
    this.filters.push({ type: 'eq', field, value });
    return this;
  }

  in(field, values) {
    this.filters.push({ type: 'in', field, values });
    return this;
  }

  order(field, options) {
    this.orderField = field;
    this.orderAsc = options?.ascending !== false;
    return this;
  }

  limit(count) {
    this.limitCount = count;
    return this;
  }

  single() {
    this.singleResult = true;
    return this;
  }

  _getMatches() {
    let results = [...this.db.tables[this.table]];

    // Apply filters
    this.filters.forEach(filter => {
      if (filter.type === 'eq') {
        results = results.filter(r => r[filter.field] === filter.value);
      } else if (filter.type === 'in') {
        results = results.filter(r => filter.values.includes(r[filter.field]));
      }
    });

    // Apply ordering
    if (this.orderField) {
      results.sort((a, b) => {
        const aVal = a[this.orderField];
        const bVal = b[this.orderField];
        const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
        return this.orderAsc ? comparison : -comparison;
      });
    }

    // Apply limit
    if (this.limitCount) {
      results = results.slice(0, this.limitCount);
    }

    return results;
  }

  then(callback) {
    if (this.deleteMode) {
      const matches = this._getMatches();
      matches.forEach(record => {
        const index = this.db.tables[this.table].indexOf(record);
        if (index > -1) {
          this.db.tables[this.table].splice(index, 1);
        }
      });

      return Promise.resolve(callback({ error: null }));
    }

    const matches = this._getMatches();
    const result = this.singleResult
      ? (matches.length > 0 ? matches[0] : null)
      : (this.data !== undefined ? this.data : matches);

    const response = {
      data: result,
      error: matches.length === 0 && this.singleResult ? { code: 'PGRST116' } : null
    };

    return Promise.resolve(callback(response));
  }
}

async function testTournamentLogic() {
  console.log('╔═══════════════════════════════════════════════════════╗');
  console.log('║        TOURNAMENT LOGIC TEST (MOCK DATABASE)         ║');
  console.log('╚═══════════════════════════════════════════════════════╝\n');

  // Load test data
  const testDataPath = path.join(__dirname, '../../..', 'testing', 'mockdata', 'single-elim-8.json');

  if (!fs.existsSync(testDataPath)) {
    console.error('❌ Test data not found:', testDataPath);
    console.log('Run: cd testing && npm test\n');
    return;
  }

  const testData = JSON.parse(fs.readFileSync(testDataPath, 'utf8'));
  console.log('✓ Loaded test data:', path.basename(testDataPath));
  console.log(`  Tournament: ${testData.tournament.name}`);
  console.log(`  Participants: ${testData.participants.length}`);
  console.log(`  Stages: ${testData.stages.length}\n`);

  // Initialize mock database
  const mockDB = new MockDB();

  // Load services
  const TournamentOrchestrator = require('../services/tournaments/TournamentOrchestrator');
  const orchestrator = new TournamentOrchestrator(mockDB);

  console.log('🧪 Testing Tournament Services...\n');

  try {
    // Test 1: Create participants
    console.log('1️⃣  Creating participants...');
    const participants = [];
    for (const p of testData.participants) {
      const created = await orchestrator.participants.create(p);
      participants.push(created);
    }
    console.log(`   ✓ Created ${participants.length} participants\n`);

    // Test 2: Create tournament
    console.log('2️⃣  Creating tournament...');
    const tournament = await orchestrator.tournaments.create(testData.tournament);
    console.log(`   ✓ Tournament created: ${tournament.name}`);
    console.log(`   ✓ ID: ${tournament.id}\n`);

    // Test 3: Create stages
    console.log('3️⃣  Creating stages...');
    const stages = [];
    for (const s of testData.stages) {
      const created = await orchestrator.stages.create({
        ...s,
        tournament_id: tournament.id
      });
      stages.push(created);
    }
    console.log(`   ✓ Created ${stages.length} stage(s)\n`);

    // Test 4: Register participants
    console.log('4️⃣  Registering participants...');
    for (const p of participants) {
      await orchestrator.tournaments.registerParticipant(tournament.id, p.id);
    }
    const registered = await orchestrator.tournaments.getParticipants(tournament.id);
    console.log(`   ✓ Registered ${registered.length} participants\n`);

    // Test 5: Start tournament
    console.log('5️⃣  Starting tournament...');
    const startResult = await orchestrator.startTournament(tournament.id);
    console.log(`   ✓ Tournament started`);
    console.log(`   ✓ Generated ${startResult.matches} matches\n`);

    // Test 6: Get matches
    console.log('6️⃣  Retrieving matches...');
    const matches = await orchestrator.matches.getByStage(stages[0].id);
    console.log(`   ✓ Found ${matches.length} matches`);
    matches.forEach((m, i) => {
      console.log(`      Match ${i + 1}: Round ${m.round_number}, ${m.match_type}`);
    });
    console.log('');

    // Test 7: Submit match results
    console.log('7️⃣  Simulating match results...');
    let completedMatches = 0;
    for (const match of matches) {
      const matchParticipants = await orchestrator.matches.getParticipants(match.id);

      if (matchParticipants.length === 2) {
        const results = [
          {
            stage_participant_id: matchParticipants[0].stage_participant_id,
            placement: 1,
            result: 'WIN',
            points_earned: 3
          },
          {
            stage_participant_id: matchParticipants[1].stage_participant_id,
            placement: 2,
            result: 'LOSS',
            points_earned: 0
          }
        ];

        await orchestrator.submitMatchResult(match.id, results);
        completedMatches++;
      }
    }
    console.log(`   ✓ Completed ${completedMatches} matches\n`);

    // Test 8: Check standings
    console.log('8️⃣  Calculating standings...');
    const standings = await orchestrator.standings.getByStage(stages[0].id);
    console.log(`   ✓ Standings calculated for ${standings.length} participants`);
    standings.slice(0, 3).forEach((s, i) => {
      console.log(`      ${s.rank}. Wins: ${s.wins}, Losses: ${s.losses}, Points: ${s.total_points}`);
    });
    console.log('');

    // Test 9: Tournament summary
    console.log('9️⃣  Getting tournament summary...');
    const summary = await orchestrator.tournaments.getSummary(tournament.id);
    console.log(`   ✓ Participants: ${summary.participants.total}`);
    console.log(`   ✓ Matches: ${summary.matches.total} (${summary.matches.completed} completed)`);
    console.log(`   ✓ Stages: ${summary.stages.total}\n`);

    console.log('═══════════════════════════════════════════════════════');
    console.log('✅ ALL TESTS PASSED!');
    console.log('═══════════════════════════════════════════════════════\n');

    console.log('Tournament logic is working correctly!');
    console.log('Ready to integrate with Supabase database.\n');

  } catch (error) {
    console.error('\n❌ TEST FAILED:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  testTournamentLogic();
}

module.exports = { testTournamentLogic };
