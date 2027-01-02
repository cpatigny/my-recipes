import assert from 'node:assert/strict';
import { test } from 'node:test';
import { selectCatalogAdmin } from './catalog-access.ts';

const user = { id: 'admin-1', email: 'admin@example.test' };
const session = { session: { userId: user.id }, user };
const adminId = user.id;

test('denies incomplete sessions and missing administrator configuration', () => {
  assert.equal(selectCatalogAdmin({ user }, adminId), null);
  assert.equal(selectCatalogAdmin({ session: session.session, user: null }, adminId), null);
  assert.equal(selectCatalogAdmin(session, ''), null);
  assert.equal(selectCatalogAdmin({ user: { ...user, id: ' ' }, session: { userId: ' ' } }, ' '), null);
});

test('grants admin access only to the configured administrator with a matching session', () => {
  assert.deepEqual(selectCatalogAdmin(session, adminId), user);
  assert.equal(selectCatalogAdmin(null, adminId), null);
  assert.equal(selectCatalogAdmin({ ...session, session: { userId: 'another-id' } }, adminId), null);
  assert.equal(selectCatalogAdmin({ ...session, user: { ...user, id: 'another-id' } }, adminId), null);
});

test('rejects a valid session for any other account, including one with the same email', () => {
  const outsideUser = { ...user, id: 'another-id' };
  assert.equal(selectCatalogAdmin({ session: { userId: outsideUser.id }, user: outsideUser }, adminId), null);
});
