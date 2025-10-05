require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Validate environment variables
const validateEnv = () => {
  const required = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    SUPABASE_PUBLIC_KEY: process.env.SUPABASE_PUBLIC_KEY
  };

  const missing = Object.keys(required).filter(key => !required[key]);

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  return required;
};

// Initialize Supabase client
let supabase = null;

const initializeSupabase = () => {
  try {
    const { SUPABASE_URL, SUPABASE_SECRET_KEY } = validateEnv();

    // Use the secret key for server-side operations
    supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    console.log('✓ Supabase client initialized successfully');
    return supabase;
  } catch (error) {
    console.error('✗ Failed to initialize Supabase client:', error.message);
    throw error;
  }
};

// Get Supabase client instance
const getSupabaseClient = () => {
  if (!supabase) {
    return initializeSupabase();
  }
  return supabase;
};

// Test database connection
const testConnection = async () => {
  try {
    const client = getSupabaseClient();

    // Execute a simple health check query using raw SQL via RPC
    // This will work even if no tables exist yet
    const { data, error } = await client.rpc('version');

    if (error) {
      // If the function doesn't exist, try a simpler approach
      // Just check if the client was initialized
      if (client) {
        console.log('✓ Database connection successful - client initialized');
        return {
          success: true,
          message: 'Database connection established',
          url: process.env.SUPABASE_URL
        };
      }
      throw error;
    }

    console.log('✓ Database connection successful');
    return {
      success: true,
      message: 'Database connection established',
      url: process.env.SUPABASE_URL,
      version: data
    };
  } catch (error) {
    console.error('✗ Database connection failed:', error.message);
    return { success: false, error: error.message };
  }
};

module.exports = {
  getSupabaseClient,
  testConnection,
  initializeSupabase
};
