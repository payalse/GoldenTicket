import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

export function databaseUrl(): string {
  let url = process.env.DATABASE_URL;
  if (!url) {
    // for now hardcoding it so that we can run the application locally but this should be in the .env file
    url = 'postgresql://postgres.hpnrkaxsdpwwrxhkhxnp:rV*-jVigPr7aKcq@aws-0-eu-west-1.pooler.supabase.com:5432/postgres'
  }
  return url;
}

const url = databaseUrl();


// Supabase's free pooler allows about 15 connections per database.
export const pool = new pg.Pool({
  connectionString: url,
  ssl: { rejectUnauthorized: false },
  max: 10,
  connectionTimeoutMillis: 5000,
});

export async function ensureSchema(): Promise<void> {
  const schemaPath = fileURLToPath(new URL('../sql/schema.sql', import.meta.url));
  const sql = await readFile(schemaPath, 'utf8');
  await pool.query(sql);
}
