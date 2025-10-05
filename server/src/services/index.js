/**
 * Services Index
 *
 * Registers all services with the dependency manager
 */

const dependencyManager = require('../core/DependencyManager');
const TournamentOrchestrator = require('./tournaments/TournamentOrchestrator');
const AuthService = require('./auth/AuthService');

// Register tournament orchestrator service
dependencyManager.register(
  'tournamentOrchestrator',
  async (deps) => {
    const { database } = deps;
    const orchestrator = new TournamentOrchestrator(database.client);

    console.log('✓ Tournament Orchestrator initialized');
    return orchestrator;
  },
  ['database'] // Depends on database
);

// Register auth service
dependencyManager.register(
  'authService',
  async (deps) => {
    const { database } = deps;
    const authService = new AuthService(database.client);

    console.log('✓ Auth Service initialized');
    return authService;
  },
  ['database'] // Depends on database
);

// Export service getters
module.exports = {
  /**
   * Get the tournament orchestrator instance
   */
  getTournamentOrchestrator: () => {
    return dependencyManager.get('tournamentOrchestrator');
  },

  /**
   * Get the auth service instance
   */
  getAuthService: () => {
    return dependencyManager.get('authService');
  }
};
