/**
 * Database Module
 *
 * This module exports database-related functionality and integrates
 * with the DependencyManager to ensure proper initialization order.
 */

const dependencyManager = require('../core/DependencyManager');

// Register database dependency
dependencyManager.register(
  'database',
  async () => {
    const { initializeSupabase, getSupabaseClient } = require('./supabase');

    // Initialize the Supabase client
    const client = initializeSupabase();

    return {
      client,
      getClient: getSupabaseClient
    };
  },
  [] // No dependencies for database (it's a foundational service)
);

// Register shutdown handler
dependencyManager.registerShutdown('database', async (db) => {
  // Supabase client doesn't need explicit cleanup, but you could add it here
  console.log('Database connection closed');
});

// Export functions that can be used after initialization
module.exports = {
  /**
   * Get the database client (must be called after initialization)
   */
  getDatabase: () => {
    return dependencyManager.get('database');
  },

  /**
   * Get the Supabase client directly
   */
  getClient: () => {
    const db = dependencyManager.get('database');
    return db.client;
  }
};
