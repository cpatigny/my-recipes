import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalogRole, selectCatalogUser } from './catalog-access.ts';

const user = { id: 'admin-1', email: 'admin@example.test' };
const session = { session: { userId: user.id }, user };
const access = { adminId: user.id, readerIds: ['reader-1', user.id] };

test('grants admin access only to the configured administrator with a matching session', () => {
  assert.deepEqual(selectCatalogUser(session, access), { ...user, role: 'admin' });
  assert.equal(selectCatalogUser(null, access), null);
  assert.equal(selectCatalogUser({ ...session, session: { userId: 'reader-1' } }, access), null);
  assert.equal(selectCatalogUser({ ...session, user: { ...user, id: 'reader-1' } }, access), null);
});

test('enables catalogue reading only for invited IDs, with no inherited admin role', () => {
  const reader = { id: 'reader-1', email: 'reader@example.test' };
  const readerSession = { session: { userId: reader.id }, user: reader };
  assert.deepEqual(selectCatalogUser(readerSession, access), { ...reader, role: 'reader' });
  assert.equal(selectCatalogUser(readerSession, { ...access, readerIds: [] }), null);
  assert.equal(catalogRole('outside-user', access), null);
});
