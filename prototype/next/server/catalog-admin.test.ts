import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { createCatalogAdminRepository } from './catalog-admin-repository.ts';
import { createRecipeRepository } from './recipe-repository.ts';

test('manages the catalogue without removing ingredients from existing recipes', async () => {
  const db = new PGlite();
  try {
    for (const name of ['001-recipes.sql', '002-recipe-editor.sql', 'demo.sql']) {
      await db.exec(await readFile(new URL(`../db/${name}`, import.meta.url), 'utf8'));
    }
    const query = async <Row>(statement: string, parameters?: (string | number | null)[]) =>
      (await db.query<Row>(statement, parameters)).rows;
    const catalogue = createCatalogAdminRepository(query);
    const recipes = createRecipeRepository(query);

    await catalogue.save('units', { id: 'cuillere', label: 'Cuillère', secondary: 'Cuillères', symbol: null }, true);
    await catalogue.save('units', { id: 'cuillere', label: 'Cuillère à soupe', secondary: 'Cuillères à soupe', symbol: 'c. à s.' }, false);
    const { units } = await recipes.editorOptions();
    assert.ok(units.some(unit => unit.id === 'cuillere' && unit.symbol === 'c. à s.'));
    assert.equal(await catalogue.remove('units', 'cuillere'), true);

    await catalogue.save('ingredients', { id: 'poire', label: 'Poire', secondary: null, symbol: null }, true);
    await catalogue.save('ingredients', { id: 'poire', label: 'Poire', secondary: 'Poires', symbol: null }, false);
    assert.ok((await catalogue.list('ingredients')).some(item => item.id === 'poire' && item.secondary === 'Poires'));
    assert.equal(await catalogue.remove('ingredients', 'poire'), true);

    await catalogue.save('categories', { id: 'plats', label: 'Plats cuisinés', secondary: 'plats', symbol: null }, false);
    assert.equal((await recipes.findBySlug('carottes-roties-au-tahini'))?.categoryName, 'Plats cuisinés');
    assert.equal(await catalogue.remove('categories', 'plats'), true);
    const saved = await recipes.findBySlug('carottes-roties-au-tahini');
    assert.equal(saved?.categoryId, null);
    assert.equal(saved?.revision, 1);
    await assert.rejects(catalogue.remove('ingredients', 'tahini'), { code: '23503' });
    await assert.rejects(catalogue.remove('units', 'gramme'), { code: '23503' });
    assert.deepEqual(await recipes.findBySlug('carottes-roties-au-tahini'), saved);
  } finally {
    await db.close();
  }
});

test('recipe deletion checks the revision and removes dependent records', async () => {
  const db = new PGlite();
  try {
    for (const name of ['001-recipes.sql', '002-recipe-editor.sql', 'demo.sql']) {
      await db.exec(await readFile(new URL(`../db/${name}`, import.meta.url), 'utf8'));
    }
    const recipes = createRecipeRepository(async <Row>(statement: string, parameters?: (string | number | null)[]) =>
      (await db.query<Row>(statement, parameters)).rows);
    const slug = 'carottes-roties-au-tahini';
    const recipe = await recipes.findBySlug(slug);
    assert.ok(recipe);
    assert.equal(await recipes.remove(recipe.id, recipe.revision + 1), false);
    assert.ok(await recipes.findBySlug(slug));
    assert.equal(await recipes.remove(recipe.id, recipe.revision), true);
    assert.equal(await recipes.findBySlug(slug), null);
    assert.equal(await recipes.findPhotoKey(slug), null);
    for (const table of ['recipe_groups', 'recipe_ingredients', 'recipe_steps']) {
      const result: { rows: { id: string }[] } = await db.query<{ id: string }>(
        `SELECT id FROM ${table} WHERE recipe_id = $1`,
        [recipe.id],
      );
      assert.deepEqual(result.rows, []);
    }
    assert.ok(await recipes.findBySlug('bouillon-minute'));
  } finally {
    await db.close();
  }
});
