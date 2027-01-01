import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recipePhotoResponse } from './recipe-photo-response.ts';

test('skips photo lookup and signing when the catalogue is disabled', async () => {
  const unavailable = async () => assert.fail('Unexpected photo lookup or signing');
  const response = await recipePhotoResponse('recette', {
    isEnabled: false,
    findPhotoKey: unavailable,
    signPhoto: unavailable,
  });
  assert.equal(response.status, 404);
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  assert.equal(response.headers.get('Location'), null);
});

test('redirects a public recipe photo to the signed URL of the stored photo', async () => {
  const response = await recipePhotoResponse('recette', {
    isEnabled: true,
    findPhotoKey: async slug => {
      assert.equal(slug, 'recette');
      return 'recipes/recipe-id/photo.webp';
    },
    signPhoto: async key => {
      assert.equal(key, 'recipes/recipe-id/photo.webp');
      return 'https://storage.example.test/private-photo';
    },
  });
  assert.equal(response.status, 307);
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  assert.equal(response.headers.get('Location'), 'https://storage.example.test/private-photo');
});

test('returns 404 without signing if the recipe has no photo', async () => {
  const response = await recipePhotoResponse('recette-sans-photo', {
    isEnabled: true,
    findPhotoKey: async () => null,
    signPhoto: async () => assert.fail('Unexpected photo signing'),
  });
  assert.equal(response.status, 404);
  assert.equal(response.headers.get('Location'), null);
});
