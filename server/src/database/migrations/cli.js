#!/usr/bin/env node

/**
 * Database Migration CLI
 *
 * Command-line tool for database operations
 */

const { initializeDatabase, checkTablesExist, dropAllTables } = require('./init');
const fs = require('fs');
const path = require('path');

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

async function executeSQLDirectly() {
  console.log('🔧 Attempting to initialize database directly...\n');

  try {
    const client = getDirectClient();
    const schemaPath = path.join(__dirname, '..', 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    // Execute the schema directly via Supabase
    // Note: This requires the SQL to be executed via Supabase Dashboard or CLI
    // as the JS client doesn't support raw SQL execution

    console.log('✓ Schema loaded');
    console.log('\nCopy the following SQL and execute it in your Supabase SQL Editor:\n');
    console.log('─'.repeat(80));
    console.log(schema);
    console.log('─'.repeat(80));
    console.log('\nOr save to a file and use Supabase CLI:');
    console.log('  supabase db reset');
    console.log('  supabase db push');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

async function checkDatabase() {
  console.log('🔍 Checking database tables...\n');

  const result = await checkTablesExist();

  if (result.error) {
    console.error('❌ Error checking database:', result.error);
    return;
  }

  console.log(`Total tables expected: ${result.total}`);
  console.log(`Tables found: ${result.existing.length}`);
  console.log(`Tables missing: ${result.missing.length}\n`);

  if (result.existing.length > 0) {
    console.log('✓ Existing tables:');
    result.existing.forEach(t => console.log(`  - ${t}`));
    console.log('');
  }

  if (result.missing.length > 0) {
    console.log('✗ Missing tables:');
    result.missing.forEach(t => console.log(`  - ${t}`));
    console.log('');
  }

  if (result.isComplete) {
    console.log('✅ Database schema is complete!\n');
  } else {
    console.log('⚠️  Database schema is incomplete. Run initialization.\n');
  }
}

async function main() {
  const command = process.argv[2];

  console.log('╔═══════════════════════════════════════════════════════╗');
  console.log('║         DATABASE MIGRATION CLI                       ║');
  console.log('╚═══════════════════════════════════════════════════════╝\n');

  switch (command) {
    case 'init':
      await initializeDatabase();
      break;

    case 'check':
      await checkDatabase();
      break;

    case 'drop':
      await dropAllTables();
      break;

    case 'sql':
      await executeSQLDirectly();
      break;

    default:
      console.log('Usage: node cli.js [command]\n');
      console.log('Commands:');
      console.log('  init   - Initialize database (shows instructions)');
      console.log('  check  - Check which tables exist');
      console.log('  drop   - Generate DROP TABLE commands');
      console.log('  sql    - Display SQL schema for manual execution\n');
  }

  process.exit(0);
}

main();
