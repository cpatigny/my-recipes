import { sqlResponse } from './sql-response.mjs';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { applyMigrations } from '../db/apply-migrations.ts';
import { accounts, previewPassword } from './accounts.mjs';
import { localConnection } from './local.mjs';
import { postgresSessions, sessionDuration } from './sessions.mjs';

if (process.env.MYRECIPES_LOCAL_PREVIEW !== '1' || process.env.DATABASE_URL !== 'postgresql://fixture:fixture@sql.example.test/demo') {
  throw new Error('The rehearsal requires the isolated preview environment');
}

const cookieName = '__Secure-neon-auth.session_token';
const docker = process.env.MYRECIPES_DOCKER === '1';
const sessions = docker ? postgresSessions(process.env.MYRECIPES_PLAYWRIGHT === '1' ? 'test' : 'dev') : new Map();
const maxAge = docker ? sessionDuration(process.env.MYRECIPES_LOCAL_SESSION_HOURS) : 3600;
const availableAccounts = process.env.MYRECIPES_PLAYWRIGHT === '1' ? accounts : accounts.slice(0, 1);
let database;

function db() {
  database ??= (async () => {
    if (process.env.MYRECIPES_DOCKER === '1') {
      return localConnection(process.env.MYRECIPES_PLAYWRIGHT === '1' ? 'test' : 'dev');
    }
    const connection = new PGlite();
    await applyMigrations(connection);
    await connection.exec(await readFile(new URL('../db/demo.sql', import.meta.url), 'utf8'));
    if (process.env.MYRECIPES_PLAYWRIGHT === '1') {
      await connection.exec(await readFile(new URL('./scroll.sql', import.meta.url), 'utf8'));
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
    const session = token && await sessions.get(token);
    const user = session && availableAccounts.find(account => account.id === session.userId);
    return Response.json(user && Date.parse(session.expiresAt) > Date.now() ? { session, user } : null);
  }
  if (path === '/auth/sign-out') {
    if (token) await sessions.delete(token);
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
      expiresAt: new Date(Date.now() + maxAge * 1000).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await sessions.set(session.token, session);
    return Response.json({ token: session.token, user, redirect: false }, {
      headers: { 'Set-Cookie': sessionCookie(session.token, `; Max-Age=${maxAge}`) },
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
    return sqlResponse(request, await db());
  }

  if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return originalFetch(input, options);
  throw new Error(`The rehearsal blocked an external request to ${url.origin}`);
};
