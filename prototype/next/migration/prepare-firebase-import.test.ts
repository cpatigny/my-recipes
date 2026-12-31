import assert from 'node:assert/strict';
import { copyFile, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { createRecipeRepository } from '../server/recipe-repository.ts';
import { prepareFirebaseImport } from './prepare-firebase-import.ts';

async function loadDemoSnapshot() {
  const fixture = new URL('../../../firebase/recipes.demo.json', import.meta.url);
  return JSON.parse(await readFile(fixture, 'utf8'));
}

test('prepares and restores records with unchanged IDs, order, text and photos', async () => {
  const photosDirectory = await mkdtemp(join(tmpdir(), 'myrecipes-photos-test-'));
  let bundleDirectory: string | undefined;
  try {
    const snapshot = await loadDemoSnapshot();
    const photo = new URL('../public/images/carottes-roties.webp', import.meta.url);
    const sourceName = 'Photo été.webp';
    await copyFile(photo, join(photosDirectory, sourceName));
    const demo = snapshot.recipes['demo-tomato-pasta'];
    const stepText = "Cuire les pâtes.\n**Servir** avec de l'huile et le mot $snapshot$.";
    demo.steps.cook.content = stepText;
    demo.nbServings = '2 à 3';
    demo.imageName = sourceName;
    demo.groups = { sauce: { name: 'Sauce', position: 0 } };
    demo.ingredients['pasta-tomatoes'].groupId = 'sauce';
    snapshot.users = { 'legacy-user': { role: 'admin' } };

    const { directory, manifest } = await prepareFirebaseImport(snapshot, photosDirectory);
    bundleDirectory = directory;
    assert.deepEqual(manifest.counts, {
      recipe_categories: 1,
      ingredient_details: 2,
      ingredient_units: 1,
      recipes: 2,
      recipe_groups: 1,
      recipe_ingredients: 3,
      recipe_steps: 2,
    });
    assert.equal(manifest.photos.length, 1);
    const [image] = manifest.photos;
    assert.equal(image.recipeId, 'demo-tomato-pasta');
    assert.equal(image.sourceName, sourceName);
    assert.deepEqual(await readFile(join(directory, 'objects', image.key)), await readFile(photo));

    const db = new PGlite();
    try {
      await db.exec(await readFile(new URL('../db/001-recipes.sql', import.meta.url), 'utf8'));
      await db.exec(await readFile(new URL('../db/002-recipe-editor.sql', import.meta.url), 'utf8'));
      const sql = await readFile(join(directory, 'import.sql'), 'utf8');
      assert.doesNotMatch(sql, /legacy-user/);
      await db.exec(sql);
      const repository = createRecipeRepository(async <Row>(statement: string, parameters?: (string | number | null)[]) => {
        return (await db.query<Row>(statement, parameters)).rows;
      });
      assert.deepEqual((await repository.list()).map(recipe => recipe.id), [
        'demo-tomato-pasta', 'demo-tomato-salad',
      ]);
      const recipe = await repository.findBySlug('pates-a-la-tomate');
      assert.ok(recipe);
      assert.equal(recipe.photoKey, image.key);
      assert.equal(recipe.servings, '2 à 3');
      assert.deepEqual(recipe.steps, [{ id: 'cook', content: stepText, position: 0 }]);
      assert.deepEqual(recipe.ingredients.map(({ id, groupId }) => [id, groupId]), [
        ['pasta', null], ['pasta-tomatoes', 'sauce'],
      ]);
      assert.equal((await repository.findBySlug('salade-de-tomates'))?.photoKey, null);
      await assert.rejects(db.exec(sql), /requires empty recipe tables/);
      await db.exec('ROLLBACK');
      assert.equal((await repository.list()).length, 2);
    } finally {
      await db.close();
    }
  } finally {
    await rm(photosDirectory, { recursive: true, force: true });
    if (bundleDirectory) await rm(bundleDirectory, { recursive: true, force: true });
  }
});

test('rejects missing photos and filenames outside the backup directory', async () => {
  const photosDirectory = await mkdtemp(join(tmpdir(), 'myrecipes-missing-photo-test-'));
  try {
    const snapshot = await loadDemoSnapshot();
    const demo = snapshot.recipes['demo-tomato-pasta'];
    demo.imageName = 'missing.webp';
    await assert.rejects(prepareFirebaseImport(snapshot, photosDirectory), /Missing regular image file/);
    demo.imageName = '../outside.webp';
    await assert.rejects(prepareFirebaseImport(snapshot, photosDirectory), /Invalid image filename/);
  } finally {
    await rm(photosDirectory, { recursive: true, force: true });
  }
});

test('rejects dangling catalog references before writing an import bundle', async () => {
  const snapshot = await loadDemoSnapshot();
  snapshot.recipes['demo-tomato-pasta'].ingredients.pasta.detailsId = 'missing-detail';
  await assert.rejects(prepareFirebaseImport(snapshot, tmpdir()), { code: '23503' });
});
