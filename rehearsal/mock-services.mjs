import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { applyMigrations } from '../db/apply-migrations.ts';
import { accounts, previewPassword } from './accounts.mjs';

if (process.env.MYRECIPES_LOCAL_PREVIEW !== '1' || process.env.DATABASE_URL !== 'postgresql://fixture:fixture@sql.example.test/demo') {
  throw new Error('The rehearsal requires the isolated preview environment');
}

const cookieName = '__Secure-neon-auth.session_token';
const sessions = new Map();
const availableAccounts = process.env.MYRECIPES_PLAYWRIGHT === '1' ? accounts : accounts.slice(0, 1);
let database;

function db() {
  database ??= (async () => {
    const connection = new PGlite();
    await applyMigrations(connection);
    await connection.exec(await readFile(new URL('../db/demo.sql', import.meta.url), 'utf8'));
    if (process.env.MYRECIPES_PLAYWRIGHT === '1') {
      await connection.exec(`
        INSERT INTO recipes (id, slug, title, servings, servings_unit, created_at)
        SELECT 'scroll-' || n, 'scroll-' || n, 'Essai défilement ' || n, '2', 'parts', '2020-01-01'
        FROM generate_series(1, 41) AS n
      `);
    }
    return connection;
  })();
  return database;
}

function sessionCookie(value, suffix = '') {
  return `${cookieName}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax${suffix}`;
}

async function authResponse(request, path) {
  const token = request.headers.get('cookie')?.split(';').map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  if (path === '/auth/get-session') {
    return Response.json(sessions.get(token) ?? null);
  }
  if (path === '/auth/sign-out') {
    sessions.delete(token);
    return Response.json({ success: true }, { headers: { 'Set-Cookie': sessionCookie('', '; Max-Age=0') } });
  }
  if (path === '/auth/sign-in/email') {
    const { email, password } = await request.json();
    const user = availableAccounts.find(account => account.email === email);
    if (!user || password !== previewPassword) {
      return Response.json({ code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid rehearsal credentials' }, { status: 401 });
    }
    const session = {
      id: randomUUID(),
      token: randomUUID(),
      userId: user.id,
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    sessions.set(session.token, { session, user });
    return Response.json({ token: session.token, user, redirect: false }, {
      headers: { 'Set-Cookie': sessionCookie(session.token) },
    });
  }
  return Response.json({}, { status: 404 });
}

const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, options) => {
  const request = new Request(input, options);
  const url = new URL(request.url);
  if (url.hostname === 'auth.example.test') return authResponse(request, url.pathname);

  if (url.hostname.endsWith('.example.test') && url.pathname === '/sql') {
    const { query, params } = await request.json();
    try {
      const { fields, rows } = await (await db()).query(query, params, { rowMode: 'array' });
      return Response.json({
        command: 'SELECT',
        fields,
        rowCount: rows.length,
        rows: rows.map(row => row.map(value => {
          if (value == null) return null;
          return typeof value === 'object' ? JSON.stringify(value) : String(value);
        })),
      });
    } catch (error) {
      return Response.json({ message: error.message, code: error.code }, { status: 400 });
    }
  }

  if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return originalFetch(input, options);
  throw new Error(`The rehearsal blocked an external request to ${url.origin}`);
};
