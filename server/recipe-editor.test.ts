import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import sharp from 'sharp';
import { applyMigrations } from '../db/apply-migrations.ts';
import { draftSchema, slugFromTitle, type RecipeDraft } from '../editor/recipe-draft.ts';
import { encodeRecipePhoto } from './recipe-photos.ts';
import { createRecipeRepository } from './recipe-repository.ts';

const draft: RecipeDraft = {
  title: 'Salade d’été', slug: 'salade-d-ete', cookTime: '15', categoryId: 'plats',
  servings: '2 à 3', servingsUnit: 'personnes', removePhoto: false,
  groups: [{ id: 'sauce', name: 'Sauce' }],
  ingredients: [
    { id: 'sel', groupId: '', detailsId: 'sel', quantity: '', unitId: '', preposition: '', additionalInfo: 'au goût' },
    { id: 'tahini', groupId: 'sauce', detailsId: 'tahini', quantity: '1,5', unitId: 'gramme', preposition: 'de', additionalInfo: '' },
  ],
  steps: [{ id: 'step1', content: 'Couper.' }, { id: 'step2', content: 'Mélanger **doucement**.' }],
};

test('create and edit preserve identity and order, reject stale writes and roll back invalid references', async () => {
  const db = new PGlite();
  try {
    await applyMigrations(db);
    await db.exec(await readFile(new URL('../db/demo.sql', import.meta.url), 'utf8'));
    const repository = createRecipeRepository(async <Row>(statement: string, parameters?: (string | number | null)[]) => {
      return (await db.query<Row>(statement, parameters)).rows;
    });
    const { categories, ingredients, units } = await repository.editorOptions();
    assert.ok(categories.some(row => row.id === 'plats'));
    assert.ok(ingredients.some(row => row.id === 'tahini'));
    assert.ok(units.some(row => row.id === 'gramme'));

    await repository.save('salade-test', null, draft, null);
    const created = await repository.findBySlug(draft.slug);
    assert.ok(created);
    assert.equal(created.id, 'salade-test');
    assert.equal(created.revision, 0);
    assert.deepEqual(created.ingredients.map(({ id, quantity, groupId }) => [id, quantity, groupId]), [
      ['sel', null, null], ['tahini', '1.5', 'sauce'],
    ]);

    const edited = { ...draft, title: 'Salade revisitée', steps: [...draft.steps].reverse() };
    const photoKey = 'recipes/salade-test/nouvelle-photo.webp';
    await repository.save(created.id, created.revision, edited, photoKey);
    assert.deepEqual(await repository.editorState(created.id), { revision: 1, photo_key: photoKey });
    const saved = await repository.findBySlug(draft.slug);
    assert.equal(saved?.id, created.id);
    assert.equal(saved?.title, edited.title);
    assert.deepEqual(saved?.steps.map(({ id }) => id), ['step2', 'step1']);

    await assert.rejects(repository.save(created.id, 0, draft, null), { code: '40001' });
    await assert.rejects(repository.save(created.id, 1, { ...draft, groups: [] }, null), { code: '23503' });
    assert.deepEqual(await repository.findBySlug(draft.slug), saved);
    await assert.rejects(repository.save('autre-recette', null, draft, null), { code: '23505' });
  } finally {
    await db.close();
  }
});

test('editor validation rejects invalid slugs, missing steps and units without quantities', () => {
  assert.equal(slugFromTitle(draft.title), draft.slug);
  assert.ok(draftSchema.safeParse(draft).success);
  assert.equal(draftSchema.safeParse({ ...draft, slug: 'Lien invalide' }).success, false);
  assert.equal(draftSchema.safeParse({ ...draft, steps: [] }).success, false);
  const ingredients = draft.ingredients.map(ingredient => ({ ...ingredient, quantity: '' }));
  assert.equal(draftSchema.safeParse({ ...draft, ingredients }).success, false);
});

test('photo normalization produces WebP and rejects a file larger than 1 Mo', async () => {
  const bytes = await readFile(new URL('../public/images/carottes-roties.webp', import.meta.url));
  const file = new File([new Uint8Array(bytes)], 'photo.webp');
  assert.equal((await sharp(await encodeRecipePhoto(file)).metadata()).format, 'webp');
  const oversized = new File([new Uint8Array(1024 * 1024 + 1)], 'large.webp');
  await assert.rejects(encodeRecipePhoto(oversized), /1 Mo/);
});

test('rejects invalid bytes and unsupported formats even with a JPEG filename and MIME type', async () => {
  const gif = await sharp({ create: { width: 2, height: 2, channels: 3, background: 'white' } }).gif().toBuffer();
  for (const bytes of [new Uint8Array(gif), new Uint8Array([0, 1, 2])]) {
    await assert.rejects(encodeRecipePhoto(new File([bytes], 'image.jpg', { type: 'image/jpeg' })));
  }
});
