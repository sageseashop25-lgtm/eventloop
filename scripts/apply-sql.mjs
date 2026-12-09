#!/usr/bin/env node
/**
 * apply-sql.mjs — run a .sql file against the EventLoop Supabase project.
 *
 * Two transports, tried in order:
 *   1. SUPABASE_ACCESS_TOKEN  -> management API
 *        POST https://api.supabase.com/v1/projects/<ref>/database/query
 *   2. SUPABASE_DB_URL        -> direct Postgres (node-postgres)
 *
 * Usage:
 *   node scripts/apply-sql.mjs supabase/001_schema.sql
 *   node scripts/apply-sql.mjs supabase/002_seed.sql
 *   node scripts/apply-sql.mjs supabase/001_schema.sql --ref ltgepszssujmzywqslsk
 */
import { readFile } from 'node:fs/promises';
import process from 'node:process';

const DEFAULT_REF = 'ltgepszssujmzywqslsk';

function arg(flag, fallback) {
  const i = process.argv.indexOf(flag);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const file = process.argv[2];
if (!file) {
  console.error('usage: node scripts/apply-sql.mjs <file.sql> [--ref <project-ref>]');
  process.exit(1);
}

const ref = arg('--ref', DEFAULT_REF);
const sql = await readFile(file, 'utf8');

async function viaManagementApi(token) {
  const url = `https://api.supabase.com/v1/projects/${ref}/database/query`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`management API ${res.status}: ${text.slice(0, 600)}`);
  return text;
}

async function viaPostgres(dbUrl) {
  const { default: pg } = await import('pg');
  const client = new pg.Client({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });
  await client.connect();
  try {
    return await client.query(sql);
  } finally {
    await client.end();
  }
}

const token = process.env.SUPABASE_ACCESS_TOKEN;
const dbUrl = process.env.SUPABASE_DB_URL;

try {
  if (token) {
    const out = await viaManagementApi(token);
    console.log(`[apply-sql] ${file} applied via management API (ref ${ref})`);
    if (out && out.trim()) console.log(out.slice(0, 1000));
  } else if (dbUrl) {
    const out = await viaPostgres(dbUrl);
    console.log(`[apply-sql] ${file} applied via Postgres`);
    console.log(out.rows?.length ? JSON.stringify(out.rows, null, 2) : 'OK');
  } else {
    console.error(
      '[apply-sql] no credentials.\n' +
        '  Set SUPABASE_ACCESS_TOKEN (personal access token) or SUPABASE_DB_URL (postgres://...).\n' +
        '  Then re-run: node scripts/apply-sql.mjs ' + file
    );
    process.exit(2);
  }
} catch (err) {
  console.error('[apply-sql] FAILED:', err.message);
  process.exit(1);
}

