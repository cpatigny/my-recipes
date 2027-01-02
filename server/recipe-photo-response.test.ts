import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coalescePhotoReads, recipePhotoResponse } from './recipe-photo-response.ts';

test('shares concurrent storage reads by key and releases both successes and failures', async () => {
  const calls: string[] = [];
  const read = coalescePhotoReads(async key => {
    calls.push(key);
    if (calls.length === 1) throw new Error('timeout');
    return { bytes: Uint8Array.of(1), contentType: 'image/webp' };
  });
  const first = read('a');
  assert.equal(first, read('a'));
  const other = read('b');
  assert.equal(other, read('b'));
  await assert.rejects(first, /timeout/);
  await other;
  await Promise.all([read('a'), read('b')]);
  assert.deepEqual(calls, ['a', 'b', 'a', 'b']);
});

const unavailable = async () => assert.fail('Unexpected storage request');
const findKey = async () => 'recipes/recipe-id/photo.webp';

test('skips all lookups for the demo and storage for unreferenced images', async () => {
  for (const isEnabled of [false, true]) {
    const response = await recipePhotoResponse({
      isEnabled, findKey: isEnabled ? async () => null : unavailable, read: unavailable,
    });
    assert.equal(response.status, 404);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  }
});

test('serves image bytes without disclosing storage credentials or redirects', async () => {
  const response = await recipePhotoResponse({
    isEnabled: true, findKey,
    read: async key => {
      assert.equal(key, await findKey());
      return { bytes: Uint8Array.of(1, 2), contentType: 'image/webp' };
    },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  assert.equal(response.headers.get('Location'), null);
  assert.equal(response.headers.get('Content-Type'), 'image/webp');
  assert.equal(response.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), Uint8Array.of(1, 2));
});

test('only successful versioned responses can be shared', async () => {
  const response = await recipePhotoResponse({
    versioned: true, isEnabled: true, findKey,
    read: async () => ({ bytes: Uint8Array.of(1), contentType: 'image/webp' }),
  });
  assert.equal(response.headers.get('Cache-Control'), 'public, max-age=2592000, immutable');
});

test('storage failures never cache or expose provider errors', async () => {
  for (const [name, status] of [['NoSuchKey', 404], ['Timeout', 503]] as const) {
    const response = await recipePhotoResponse({
      versioned: true, isEnabled: true, findKey,
      read: async () => { throw Object.assign(new Error('private details'), { name }); },
    });
    assert.equal(response.status, status);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
    assert.equal(await response.text(), '');
  }
});
