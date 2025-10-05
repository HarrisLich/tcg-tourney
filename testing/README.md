# TCG Tournament Testing Suite

Comprehensive testing suite for generating mock tournament data and simulating complete tournament execution. This suite helps validate database logic before implementation.

## Directory Structure

```
testing/
├── scripts/
│   ├── dataGenerator.js       # Mock data generation
│   ├── tournamentSimulator.js # Tournament simulation engine
│   └── runTests.js            # Main test runner
├── mockdata/                  # Generated mock tournament data
├── output/                    # Simulation results
├── package.json
└── README.md
```

## Features

### Data Generator
- **Random Tournament Generation**: Creates tournaments with configurable parameters
- **Multiple Formats**: Supports all tournament formats from db.md
  - Single Elimination
  - Double Elimination
  - Round Robin
  - Swiss
  - Free-For-All
  - Grand Prix
  - Time Trial
  - Multi-Stage Tournaments
- **Realistic Participants**: Generates players and teams with random names and stats
- **Test Scenarios**: Pre-configured tournament scenarios for specific testing needs

### Tournament Simulator
- **Complete Tournament Execution**: Simulates tournaments from start to finish
- **Match Generation**: Creates all matches based on format rules
- **Result Simulation**: Generates realistic match results and scores
- **Standings Calculation**: Computes rankings, wins, losses, and points
- **Multi-Stage Support**: Handles advancement between stages
- **Winner Determination**: Identifies tournament winners

## Usage

### Install Dependencies
```bash
cd testing
npm install
```

### Run All Tests (Generate + Simulate)
```bash
npm test
```

### Generate Mock Data Only
```bash
npm run generate
```

### Run Simulations Only
```bash
npm run simulate
```

### Direct Script Usage
```bash
node scripts/runTests.js [command]

Commands:
  mockdata  - Generate mock tournament data only
  simulate  - Run tournament simulations only
  all       - Generate mockdata and run simulations (default)
```

## Generated Files

### Mock Data (`/mockdata`)
Raw tournament data without simulation results:

- `test-scenarios.json` - 6 pre-configured test scenarios
- `tournament-set.json` - 10 random tournaments
- `single-elim-8.json` - 8-player single elimination
- `double-elim-16.json` - 16-player double elimination
- `swiss-32.json` - 32-player swiss
- `round-robin-12.json` - 12-team round robin
- `grand-prix-24.json` - 24-player grand prix
- `multi-stage-32.json` - 32-player multi-stage tournament

### Simulation Output (`/output`)
Complete simulated tournaments with all matches, results, and standings:

- `simulation-single-elim-8.json`
- `simulation-double-elim-16.json`
- `simulation-swiss-32.json`
- `simulation-round-robin-12.json`
- `simulation-grand-prix-24.json`
- `simulation-multi-stage-32.json`
- `simulation-summary.json` - Overview of all simulations

## JSON Structure

### Mock Data Structure
```json
{
  "tournament": { ... },
  "stages": [ ... ],
  "participants": [ ... ],
  "tournamentParticipants": [ ... ]
}
```

### Simulation Output Structure
```json
{
  "tournament": { ... },
  "stages": [ ... ],
  "participants": [ ... ],
  "tournamentParticipants": [ ... ],
  "stageResults": [ ... ],
  "matches": [ ... ],
  "matchParticipants": [ ... ],
  "standings": [ ... ],
  "summary": {
    "total_matches": 7,
    "total_participants": 8,
    "stages_completed": 1,
    "winner": { ... }
  }
}
```

## Test Scenarios

### Scenario 1: Single Elimination (8 players)
- Format: SINGLE_ELIM
- Participants: 8 individuals
- Expected Matches: 7 (4 + 2 + 1)

### Scenario 2: Double Elimination (16 players)
- Format: DOUBLE_ELIM
- Participants: 16 individuals
- Features: Winners bracket, losers bracket, grand final

### Scenario 3: Swiss (32 players)
- Format: SWISS
- Participants: 32 individuals
- Rounds: 5-7 rounds
- Features: Swiss pairing system

### Scenario 4: Round Robin (12 teams)
- Format: ROUND_ROBIN
- Participants: 12 teams
- Expected Matches: 66 (every team plays every other team)

### Scenario 5: Multi-Stage (32 players)
- Format: MULTI_STAGE (Swiss → Single Elim)
- Participants: 32 individuals
- Stage 1: Swiss rounds
- Stage 2: Top 8 advance to playoffs

### Scenario 6: Grand Prix (24 players)
- Format: GRAND_PRIX
- Participants: 24 individuals
- Rounds: 5-10 races
- Features: Points-based scoring system

## Using Generated Data

The generated JSON files can be used to:

1. **Test Database Schema**: Validate table structures match the data
2. **Test Insert Operations**: Bulk insert tournaments into the database
3. **Test Queries**: Verify standings calculations, match lookups, etc.
4. **Test Business Logic**: Validate tournament progression rules
5. **Performance Testing**: Use large datasets to test query performance
6. **API Testing**: Use as fixtures for API endpoint testing

## Example: Using Simulation Data

```javascript
const fs = require('fs');

// Load a simulated tournament
const simulation = JSON.parse(
  fs.readFileSync('./output/simulation-single-elim-8.json', 'utf8')
);

// Access tournament data
console.log('Tournament:', simulation.tournament.name);
console.log('Winner:', simulation.summary.winner.name);
console.log('Total Matches:', simulation.matches.length);

// Iterate through matches
simulation.matches.forEach(match => {
  console.log(`Round ${match.round_number}, Match ${match.match_number}`);
});

// View final standings
simulation.standings
  .sort((a, b) => a.rank - b.rank)
  .forEach(standing => {
    console.log(`Rank ${standing.rank}: ${standing.total_points} points`);
  });
```

## Next Steps

Use this generated data to:

1. Create database tables based on the structure
2. Write database insertion scripts
3. Test database queries and constraints
4. Validate business logic implementation
5. Build API endpoints with real-world data scenarios

## Notes

- All IDs are UUIDs for consistency with production data
- Timestamps are generated relative to current date
- Match results are randomized but follow format rules
- Points and scores follow realistic ranges
- Multi-stage tournaments properly handle participant advancement
