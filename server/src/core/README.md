# Dependency Manager

## Overview

The DependencyManager is a centralized system for managing application dependencies and their initialization lifecycle. It prevents circular dependency issues and ensures proper initialization order.

## Usage

### 1. Register Dependencies

```javascript
const dependencyManager = require('./core/DependencyManager');

// Register a dependency
dependencyManager.register(
  'serviceName',           // Unique identifier
  async (deps) => {        // Initialization function
    // Initialize your service here
    return serviceInstance;
  },
  ['dependency1', 'dependency2'] // Dependencies (optional)
);
```

### 2. Register Shutdown Handlers (Optional)

```javascript
dependencyManager.registerShutdown('serviceName', async (instance) => {
  // Clean up resources
  await instance.close();
});
```

### 3. Initialize All Dependencies

```javascript
await dependencyManager.initialize();
```

### 4. Access Dependencies

```javascript
const service = dependencyManager.get('serviceName');
```

## Example

```javascript
// src/services/cache/index.js
const dependencyManager = require('../core/DependencyManager');

dependencyManager.register(
  'cache',
  async (deps) => {
    const redis = await createRedisClient();
    return { client: redis };
  },
  [] // No dependencies
);

module.exports = {
  getCache: () => dependencyManager.get('cache')
};
```

```javascript
// src/services/auth/index.js
const dependencyManager = require('../core/DependencyManager');

dependencyManager.register(
  'auth',
  async (deps) => {
    const { database } = deps;
    return createAuthService(database);
  },
  ['database', 'cache'] // Depends on database and cache
);

module.exports = {
  getAuth: () => dependencyManager.get('auth')
};
```

## Features

- **Dependency Resolution**: Automatically resolves initialization order using topological sort
- **Circular Dependency Detection**: Throws error if circular dependencies are detected
- **Graceful Shutdown**: Shutdown dependencies in reverse initialization order
- **Status Monitoring**: Check initialization status and dependency tree
- **Error Handling**: Clear error messages for missing or misconfigured dependencies

## Benefits

1. **No Circular Dependencies**: Dependencies are initialized in the correct order
2. **Single Initialization**: Each dependency is initialized exactly once
3. **Clean Shutdown**: Proper cleanup of resources on application exit
4. **Type Safety**: Dependencies are validated at initialization time
5. **Clear Structure**: Explicit dependency relationships

## Best Practices

1. Register all dependencies before calling `initialize()`
2. Only access dependencies after `initialize()` completes
3. Always register shutdown handlers for resources that need cleanup
4. Keep dependency graphs shallow when possible
5. Use descriptive dependency names
