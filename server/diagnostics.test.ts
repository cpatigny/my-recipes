import assert from 'node:assert/strict';
import { test } from 'node:test';
import { authRequest, DatabaseFailure, reportFailure, timed } from './diagnostics.ts';
import { recipePhotoResponse } from './recipe-photo-response.ts';

test('auth failures only log known reasons and never return provider details', async t => {
  const log = t.mock.method(console, 'warn', () => {});
  const secret = 'fixture@example.test';
  const result = await authRequest('auth.login', async () => ({ error: { code: 'INVALID_ORIGIN', message: secret } }));
  assert.equal(result, null);
  assert.equal(await authRequest('auth.session', async () => { throw new Error(secret); }), null);
  reportFailure('photo.write', { code: secret, status: 429 });
  reportFailure('database.query', { code: secret, details: { password: secret } });
  const entries = log.mock.calls.map(call => JSON.parse(call.arguments[0]));
  assert.deepEqual(entries.map(entry => entry.reason), [
    'INVALID_ORIGIN', 'UNAVAILABLE', 'TOO_MANY_REQUESTS', 'UNAVAILABLE',
  ]);
  assert.ok(!JSON.stringify(entries).includes(secret));
  assert.equal(new Set(entries.map(entry => entry.eventId)).size, 4);
});

test('photo responses reuse the database event ID without duplicating logs', async t => {
  const log = t.mock.method(console, 'warn', () => {});
  const response = await recipePhotoResponse({
    isEnabled: true,
    findKey: async () => { throw new DatabaseFailure({ code: '23503', message: 'private' }); },
    read: async () => assert.fail('unexpected storage read'),
  });
  assert.equal(response.status, 503);
  assert.equal(log.mock.callCount(), 1);
  const entry = JSON.parse(log.mock.calls[0].arguments[0]);
  assert.equal(entry.reason, '23503');
  assert.equal(entry.operation, 'database.query');
  assert.equal(response.headers.get('X-Event-Id'), entry.eventId);
});

test('quick successes are silent and slow operations only report duration', async t => {
  const log = t.mock.method(console, 'warn', () => {});
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const session = { data: 'private', error: null };
  assert.equal(await authRequest('auth.session', async () => session), session);
  assert.equal(log.mock.callCount(), 0);
  await timed('photo.read', async () => { now += 1600; return 'private'; });
  assert.deepEqual(JSON.parse(log.mock.calls[0].arguments[0]), {
    operation: 'photo.read', durationMs: 1600, reason: 'SLOW',
  });
});
