import { createHash } from 'node:crypto';
import { Pool } from 'pg';
import { localConfig } from './local.mjs';

const digest = token => createHash('sha256').update(token).digest('hex');

export function sessionDuration(value = '24') {
  const hours = Number(value);
  if (!Number.isInteger(hours) || hours < 1 || hours > 720) {
    throw new Error('MYRECIPES_LOCAL_SESSION_HOURS must be an integer from 1 to 720');
  }
  return hours * 3600;
}

// Only the rehearsal launcher creates this schema. Prisma and backups use public.
export async function prepareSessions(mode) {
  const pool = new Pool({ connectionString: localConfig(mode).url });
  try {
    await pool.query(`
      CREATE SCHEMA IF NOT EXISTS rehearsal;
      CREATE TABLE IF NOT EXISTS rehearsal.sessions (
        token_hash text PRIMARY KEY,
        session_id uuid NOT NULL,
        user_id text NOT NULL,
        created_at timestamptz NOT NULL,
        expires_at timestamptz NOT NULL
      );
      DELETE FROM rehearsal.sessions WHERE expires_at <= now();
    `);
  } finally {
    await pool.end();
  }
}

export function postgresSessions(mode) {
  const pool = new Pool({ connectionString: localConfig(mode).url, allowExitOnIdle: true });
  return {
    async set(token, session) {
      await pool.query('DELETE FROM rehearsal.sessions WHERE expires_at <= now()');
      await pool.query(`
        INSERT INTO rehearsal.sessions (token_hash, session_id, user_id, created_at, expires_at)
        VALUES ($1, $2, $3, $4, $5)
      `, [digest(token), session.id, session.userId, session.createdAt, session.expiresAt]);
    },
    async get(token) {
      const { rows: [row] } = await pool.query(`
        SELECT session_id, user_id, created_at, expires_at FROM rehearsal.sessions
        WHERE token_hash = $1 AND expires_at > now()
      `, [digest(token)]);
      if (!row) return null;
      return {
        id: row.session_id, token, userId: row.user_id,
        createdAt: row.created_at.toISOString(), updatedAt: row.created_at.toISOString(),
        expiresAt: row.expires_at.toISOString(),
      };
    },
    async delete(token) {
      await pool.query('DELETE FROM rehearsal.sessions WHERE token_hash = $1', [digest(token)]);
    },
  };
}
