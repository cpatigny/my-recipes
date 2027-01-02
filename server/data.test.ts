import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { applyMigrations } from '../db/apply-migrations.ts';
import { createNeonRecipeRepository, createRecipeRepository } from './recipe-repository.ts';
import { createRecipePhotoReader } from './recipe-photos.ts';

test('reads the migrated recipe shape and ordering from PostgreSQL', async () => {
  const db = new PGlite();
  try {
    await applyMigrations(db);
    await db.exec(await readFile(new URL('../db/demo.sql', import.meta.url), 'utf8'));
    const repository = createRecipeRepository(async <Row>(statement: string, parameters?: (string | number | null)[]) => {
      return (await db.query<Row>(statement, parameters)).rows;
    });

    await db.exec("INSERT INTO recipe_categories VALUES ('vide', 'Vide', 'vide')");
    const { recipes: summaries, categories } = await repository.catalog();
    assert.deepEqual(summaries.map(({ id }) => id), ['demo-carottes', 'demo-bouillon']);
    assert.deepEqual(categories, [{ name: 'Plats', slug: 'plats' }, { name: 'Vide', slug: 'vide' }]);
    const version = summaries[0].photoVersion;
    assert.ok(version && /^[a-f0-9]{32}$/.test(version));
    assert.equal(summaries[1].photoVersion, null);
    assert.ok(summaries.every(row => !('photoKey' in row)));

    const recipe = await repository.findBySlug('carottes-roties-au-tahini');
    assert.ok(recipe);
    assert.equal(recipe.servings, '2 à 3');
    assert.equal(recipe.categorySlug, 'plats');
    assert.equal(recipe.photoKey, 'recipes/demo-carottes/photo.webp');
    assert.equal(await repository.findPhotoKey(recipe.slug), recipe.photoKey);
    const basket = await repository.listShoppingRecipes([recipe.id, 'recette-supprimee']);
    assert.equal(basket.length, 1);
    assert.equal(basket[0].photoVersion, version);
    assert.equal(recipe.photoVersion, version);
    assert.equal(await repository.findVersionedPhoto(recipe.id, version), recipe.photoKey);
    await db.exec("UPDATE recipes SET revision = revision + 1 WHERE id = 'demo-carottes'");
    assert.equal(await repository.findVersionedPhoto(recipe.id, version), recipe.photoKey);
    await db.exec("UPDATE recipes SET photo_key = 'recipes/demo-carottes/other.webp' WHERE id = 'demo-carottes'");
    assert.equal(await repository.findVersionedPhoto(recipe.id, version), null);
    assert.equal(basket[0].id, recipe.id);
    assert.deepEqual(basket[0].ingredients, recipe.ingredients);
    assert.deepEqual(recipe.groups.map(({ id }) => id), ['legumes', 'sauce']);
    assert.deepEqual(recipe.ingredients.map(({ id, quantity, groupId }) => [id, quantity, groupId]), [
      ['i-1', '200', 'legumes'],
      ['i-2', '1.5', 'sauce'],
      ['i-3', null, null],
    ]);
    assert.deepEqual(recipe.steps.map(({ content }) => content), [
      'Faire **rôtir** les carottes.',
      'Servir avec le tahini.',
    ]);
    assert.equal(recipe.ingredients[0].unitSymbol, 'g');

    const sparse = await repository.findBySlug('bouillon-minute');
    assert.ok(sparse);
    assert.equal(sparse.cookTimeMinutes, null);
    assert.equal(sparse.photoKey, null);
    assert.equal(await repository.findPhotoKey(sparse.slug), null);
    assert.equal(await repository.findPhotoKey('recette-inconnue'), null);
    assert.deepEqual([sparse.groups, sparse.ingredients, sparse.steps], [[], [], []]);
    assert.equal(await repository.findBySlug('recette-inconnue'), null);

    await assert.rejects(db.exec(`
      INSERT INTO recipe_ingredients (recipe_id, id, position, details_id, group_id)
      VALUES ('demo-bouillon', 'i-1', 1, 'sel', 'sauce')
    `), { code: '23503' });
  } finally {
    await db.close();
  }
});

test('rejects invalid object keys before accessing storage', async () => {
  const read = createRecipePhotoReader({
    NEON_PHOTO_ENDPOINT: 'https://storage.example.test',
    NEON_PHOTO_REGION: 'eu-central-1',
    NEON_PHOTO_READ_KEY_ID: 'test-key-id',
    NEON_PHOTO_READ_SECRET: 'test-key-secret',
    NEON_PHOTO_BUCKET: 'demo-photos',
  });
  await assert.rejects(read('recipes/../photo.webp'), /Invalid recipe photo key/);
});

test('fails closed without explicit server configuration', () => {
  assert.throws(() => createNeonRecipeRepository(''), /DATABASE_URL/);
  assert.throws(() => createRecipePhotoReader({}), /not configured/);
  assert.throws(() => createRecipePhotoReader({
    MYRECIPES_LOCAL_PREVIEW: '1',
    NEON_PHOTO_ENDPOINT: 'http://127.0.0.1:1234',
    NEON_PHOTO_REGION: 'eu-central-1',
    NEON_PHOTO_READ_KEY_ID: 'fixture-key',
    NEON_PHOTO_READ_SECRET: 'fixture-secret',
    NEON_PHOTO_BUCKET: 'demo-photos',
  }), /requires an HTTPS endpoint/);
});
