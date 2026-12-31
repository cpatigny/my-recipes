import assert from 'node:assert/strict';
import { test } from 'node:test';
import { selectAdminUser } from './admin-access.ts';

const user = { id: 'admin-1', email: 'admin@example.test' };
const session = { session: { userId: user.id }, user };

test('grants access only to the configured administrator with a matching session', () => {
  assert.deepEqual(selectAdminUser(session, user.id), user);
  assert.equal(selectAdminUser(session, 'another-user'), null);
  assert.equal(selectAdminUser(session, undefined), null);
  assert.equal(selectAdminUser(session, ''), null);
  assert.equal(selectAdminUser(null, user.id), null);
  assert.equal(selectAdminUser({ ...session, session: { userId: 'another-user' } }, user.id), null);
  assert.equal(selectAdminUser({ ...session, user: { ...user, id: 'another-user' } }, user.id), null);
});
