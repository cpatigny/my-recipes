import assert from 'node:assert/strict';
import { test } from 'node:test';
import { usesNeonCatalog } from './catalog-mode.ts';

test('a preview build ignores an inherited Neon catalogue setting', t => {
  const original = process.env;
  t.after(() => { process.env = original; });
  process.env = { ...original, MYRECIPES_CATALOG: 'neon', MYRECIPES_DEMO_BUILD: '1' };
  assert.equal(usesNeonCatalog(), false);
  process.env.MYRECIPES_DEMO_BUILD = '0';
  assert.equal(usesNeonCatalog(), true);
  delete process.env.MYRECIPES_CATALOG;
  assert.equal(usesNeonCatalog(), false);
});
