import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { postgresSessions, prepareSessions, sessionDuration } from './sessions.mjs';

test('Docker sessions survive a new server and reject expired or revoked tokens', async () => {
  assert.equal(sessionDuration(), 86400);
  assert.throws(() => sessionDuration('0'));
  await prepareSessions('test');
  const first = postgresSessions('test');
  const token = randomUUID();
  const now = new Date().toISOString();
  const session = {
    id: randomUUID(), token, userId: 'preview-admin', createdAt: now, updatedAt: now,
    expiresAt: new Date(Date.now() + 60000).toISOString(),
  };
  await first.set(token, session);
  await prepareSessions('test');
  const second = postgresSessions('test');
  assert.deepEqual(await second.get(token), session);
  await second.delete(token);
  assert.equal(await first.get(token), null);
  await first.set(token, { ...session, expiresAt: new Date(0).toISOString() });
  assert.equal(await second.get(token), null);
  await second.delete(token);
});
