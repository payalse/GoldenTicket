import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

export function databaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    // Without this, pg quietly falls back to localhost:5432.
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env and paste your Supabase URL.');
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
