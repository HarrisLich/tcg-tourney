/**
 * Database Initialization Script
 *
 * Initializes all database tables and schema
 */

const fs = require('fs');
const path = require('path');

/**
 * Get Supabase client directly (for migrations)
 */
function getDirectClient() {
  require('dotenv').config();
  const { createClient } = require('@supabase/supabase-js');

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SECRET_KEY');
  }

  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
}

/**
 * Run SQL from file
 */
async function runSQLFile(client, filepath) {
  const sql = fs.readFileSync(filepath, 'utf8');

  // Split by semicolons but keep CREATE TRIGGER statements together
  const statements = sql
    .split(/;\s*(?=(?:[^']*'[^']*')*[^']*$)/)
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  for (const statement of statements) {
    if (statement) {
      try {
        // Use RPC to execute raw SQL
        const { data, error } = await client.rpc('exec_sql', {
          sql_query: statement
        });

        if (error) {
          console.error('Error executing statement:', error);
          throw error;
        }
      } catch (err) {
        console.error('Failed to execute SQL:', statement.substring(0, 100) + '...');
        throw err;
      }
    }
  }
}

/**
 * Initialize database schema
 */
async function initializeDatabase() {
  console.log('🔧 Initializing database schema...\n');

  try {
    const client = getDirectClient();
    const schemaPath = path.join(__dirname, '..', 'schema.sql');

    // Check if schema file exists
    if (!fs.existsSync(schemaPath)) {
      throw new Error(`Schema file not found: ${schemaPath}`);
    }

    console.log('📄 Reading schema file...');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    console.log('📊 Creating tables...');

    // For Supabase, we need to execute SQL via the REST API or use migrations
    // Since Supabase uses PostgreSQL, we can use the client directly

    // Execute schema using Supabase SQL editor or migrations
    // For now, we'll provide instructions to run manually

    console.log('\n⚠️  Database Initialization Instructions:\n');
    console.log('To initialize the database, follow these steps:\n');
    console.log('1. Go to your Supabase Dashboard');
    console.log('2. Navigate to the SQL Editor');
    console.log('3. Copy and paste the contents of server/src/database/schema.sql');
    console.log('4. Click "Run" to execute the schema\n');
    console.log('Alternatively, you can use the Supabase CLI:\n');
    console.log('  supabase db reset\n');
    console.log(`Schema file location: ${schemaPath}\n`);

    return {
      success: true,
      message: 'Schema file ready for manual execution',
      schemaPath
    };

  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Check if tables exist
 */
async function checkTablesExist() {
  try {
    const client = getDirectClient();

    const tables = [
      'participants',
      'tournaments',
      'tournament_participants',
      'stages',
      'stage_participants',
      'matches',
      'match_participants',
      'standings',
      'groups'
    ];

    const existingTables = [];
    const missingTables = [];

    for (const table of tables) {
      const { data, error } = await client
        .from(table)
        .select('*')
        .limit(1);

      if (error) {
        if (error.code === 'PGRST116' || error.message.includes('does not exist')) {
          missingTables.push(table);
        } else {
          console.error(`Error checking table ${table}:`, error.message);
        }
      } else {
        existingTables.push(table);
      }
    }

    return {
      total: tables.length,
      existing: existingTables,
      missing: missingTables,
      isComplete: missingTables.length === 0
    };

  } catch (error) {
    console.error('Error checking tables:', error.message);
    return {
      total: 0,
      existing: [],
      missing: [],
      isComplete: false,
      error: error.message
    };
  }
}

/**
 * Drop all tables (use with caution!)
 */
async function dropAllTables() {
  console.log('⚠️  WARNING: Dropping all tables!\n');

  const tables = [
    'standings',
    'match_participants',
    'matches',
    'stage_participants',
    'stages',
    'tournament_participants',
    'tournaments',
    'groups',
    'participants'
  ];

  console.log('This will delete the following tables:');
  tables.forEach(t => console.log(`  - ${t}`));
  console.log('\nPlease run this SQL manually in Supabase SQL Editor:\n');

  tables.forEach(table => {
    console.log(`DROP TABLE IF EXISTS ${table} CASCADE;`);
  });

  console.log('\nDROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;');
  console.log('');

  return {
    success: true,
    message: 'Drop commands generated. Run manually in SQL editor.'
  };
}

module.exports = {
  initializeDatabase,
  checkTablesExist,
  dropAllTables
};
