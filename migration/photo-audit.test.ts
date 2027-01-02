import assert from 'node:assert/strict';
import { test } from 'node:test';
import { auditPhotos, cleanPhotos } from './photo-audit.ts';

const now = Date.UTC(2027, 0, 1);
const later = now + 30 * 86400000;
const object = (name: string) => ({
  key: 'recipes/' + name + '/12345678-1234-4123-8123-123456789abc.webp',
  size: 12, modified: now - 1000, etag: '"fixture"',
});
const live = object('live');
const old = object('old');
const imported = { ...old, key: 'recipes/' + 'a'.repeat(64) + '/' + 'b'.repeat(64) + '.jpeg' };
const initial = auditPhotos('target', [live.key], [live, old, imported], now);
const never = async () => assert.fail('Unexpected access');

test('reports missing links and potential duplicates while keeping unknown and incomplete objects', () => {
  const report = auditPhotos('target', [live.key, live.key, 'missing'], [
    live, old, { ...object('partial'), etag: undefined }, { ...object('other'), key: 'recipes/archive/photo.jpg' },
  ], now);
  assert.deepEqual(report.missing, ['missing']);
  assert.deepEqual(report.candidates, [old]);
  assert.equal(report.skipped.length, 2);
  assert.equal(report.summary.sharedReferences, 1);
  assert.equal(report.summary.bytes, 48);
  assert.equal(report.summary.candidateBytes, 12);
  assert.equal(report.possibleDuplicates[0].length, 3);
  assert.throws(() => auditPhotos('target', [], [old, old]));
});

test('blocks premature, cross-target, empty, incomplete and malformed cleanup attempts', async () => {
  const actions = { inspect: never, referenced: never, remove: never };
  for (const current of [
    auditPhotos('target', [live.key], [live, old], later - 1),
    auditPhotos('other', [live.key], [live, old], later),
    auditPhotos('target', [], [live, old], later),
    auditPhotos('target', [live.key], [old], later),
  ]) await assert.rejects(cleanPhotos(initial, current, actions), /Unsafe inventory/);
  for (const previous of [auditPhotos('target', [], [old], now), auditPhotos('target', [live.key], [old], now)]) {
    await assert.rejects(cleanPhotos(previous, auditPhotos('target', [live.key], [live, old], later), actions));
  }
  await assert.rejects(cleanPhotos({ ...initial, candidates: [{ ...old, key: '../other' }] },
    auditPhotos('target', [live.key], [live, old], later), actions));
});

test('only removes unchanged orphans seen in both inventories and rechecks just before deletion', async () => {
  const current = auditPhotos('target', [live.key], [live, old, imported, object('new')], later);
  const removed: string[] = [];
  const count = await cleanPhotos(initial, current, {
    inspect: async key => key === old.key ? old : imported,
    referenced: async key => key === imported.key,
    remove: async (key, etag) => { assert.equal(etag, old.etag); removed.push(key); },
  });
  assert.equal(count, 1);
  assert.deepEqual(removed, [old.key]);
  const changed = auditPhotos('target', [live.key, imported.key], [live, old, imported], later);
  assert.equal(await cleanPhotos(initial, changed, {
    inspect: async key => { assert.equal(key, old.key); return { ...old, etag: 'changed' }; },
    referenced: never, remove: never,
  }), 0);
});
