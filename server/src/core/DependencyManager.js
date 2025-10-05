/**
 * DependencyManager
 *
 * Centralized dependency initialization and lifecycle management
 * to prevent circular dependencies and ensure proper initialization order.
 *
 * Pattern:
 * 1. Register all dependencies with their initialization functions
 * 2. Initialize them in the correct order
 * 3. Provide a single point of access for all dependencies
 * 4. Handle graceful shutdown
 */

class DependencyManager {
  constructor() {
    this.dependencies = new Map();
    this.initialized = new Map();
    this.initializationOrder = [];
    this.isInitialized = false;
  }

  /**
   * Register a dependency
   * @param {string} name - Unique identifier for the dependency
   * @param {Function} initFn - Async function that initializes and returns the dependency
   * @param {Array<string>} dependsOn - Array of dependency names this depends on
   */
  register(name, initFn, dependsOn = []) {
    if (this.dependencies.has(name)) {
      throw new Error(`Dependency '${name}' is already registered`);
    }

    this.dependencies.set(name, {
      name,
      initFn,
      dependsOn,
      shutdownFn: null
    });

    console.log(`📦 Registered dependency: ${name}`);
  }

  /**
   * Register a shutdown function for a dependency
   * @param {string} name - Dependency name
   * @param {Function} shutdownFn - Async function to clean up the dependency
   */
  registerShutdown(name, shutdownFn) {
    const dep = this.dependencies.get(name);
    if (!dep) {
      throw new Error(`Dependency '${name}' not found`);
    }
    dep.shutdownFn = shutdownFn;
  }

  /**
   * Resolve initialization order using topological sort
   * @returns {Array<string>} Ordered list of dependency names
   */
  _resolveInitializationOrder() {
    const visited = new Set();
    const visiting = new Set();
    const order = [];

    const visit = (name) => {
      if (visited.has(name)) return;

      if (visiting.has(name)) {
        throw new Error(`Circular dependency detected involving '${name}'`);
      }

      visiting.add(name);

      const dep = this.dependencies.get(name);
      if (!dep) {
        throw new Error(`Dependency '${name}' not registered`);
      }

      // Visit dependencies first
      for (const depName of dep.dependsOn) {
        visit(depName);
      }

      visiting.delete(name);
      visited.add(name);
      order.push(name);
    };

    // Visit all dependencies
    for (const name of this.dependencies.keys()) {
      visit(name);
    }

    return order;
  }

  /**
   * Initialize all dependencies in the correct order
   * @returns {Promise<void>}
   */
  async initialize() {
    if (this.isInitialized) {
      console.warn('⚠️  Dependencies already initialized');
      return;
    }

    console.log('🚀 Initializing dependencies...\n');

    try {
      // Resolve initialization order
      this.initializationOrder = this._resolveInitializationOrder();

      console.log('📋 Initialization order:', this.initializationOrder.join(' → '));
      console.log('');

      // Initialize each dependency in order
      for (const name of this.initializationOrder) {
        const dep = this.dependencies.get(name);

        console.log(`⏳ Initializing ${name}...`);

        // Get dependencies this one depends on
        const deps = {};
        for (const depName of dep.dependsOn) {
          deps[depName] = this.initialized.get(depName);
        }

        // Initialize with dependencies
        const instance = await dep.initFn(deps);
        this.initialized.set(name, instance);

        console.log(`✓ ${name} initialized successfully`);
      }

      this.isInitialized = true;
      console.log('\n✅ All dependencies initialized successfully\n');
    } catch (error) {
      console.error('❌ Failed to initialize dependencies:', error.message);
      throw error;
    }
  }

  /**
   * Get an initialized dependency
   * @param {string} name - Dependency name
   * @returns {any} The initialized dependency
   */
  get(name) {
    if (!this.isInitialized) {
      throw new Error('Dependencies not initialized. Call initialize() first.');
    }

    if (!this.initialized.has(name)) {
      throw new Error(`Dependency '${name}' not found or not initialized`);
    }

    return this.initialized.get(name);
  }

  /**
   * Check if a dependency exists and is initialized
   * @param {string} name - Dependency name
   * @returns {boolean}
   */
  has(name) {
    return this.initialized.has(name);
  }

  /**
   * Gracefully shutdown all dependencies in reverse order
   * @returns {Promise<void>}
   */
  async shutdown() {
    if (!this.isInitialized) {
      console.log('⚠️  No dependencies to shutdown');
      return;
    }

    console.log('\n🛑 Shutting down dependencies...\n');

    // Shutdown in reverse order
    const shutdownOrder = [...this.initializationOrder].reverse();

    for (const name of shutdownOrder) {
      const dep = this.dependencies.get(name);

      if (dep.shutdownFn) {
        console.log(`⏳ Shutting down ${name}...`);
        try {
          await dep.shutdownFn(this.initialized.get(name));
          console.log(`✓ ${name} shutdown successfully`);
        } catch (error) {
          console.error(`✗ Error shutting down ${name}:`, error.message);
        }
      }
    }

    this.initialized.clear();
    this.isInitialized = false;
    console.log('\n✅ All dependencies shutdown\n');
  }

  /**
   * Get current status of all dependencies
   * @returns {Object}
   */
  getStatus() {
    return {
      isInitialized: this.isInitialized,
      registered: Array.from(this.dependencies.keys()),
      initialized: Array.from(this.initialized.keys()),
      initializationOrder: this.initializationOrder
    };
  }
}

// Export singleton instance
const dependencyManager = new DependencyManager();

module.exports = dependencyManager;
