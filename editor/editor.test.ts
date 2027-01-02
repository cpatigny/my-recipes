import assert from 'node:assert/strict';
import { test } from 'node:test';
import { editorIngredientText } from './ingredient-text.ts';
import { informationSchema, ingredientSchema, preparationSchema, type EditorOptions } from './recipe-draft.ts';

const options: EditorOptions = {
  categories: [],
  ingredients: [{ id: 'ail', name: 'ail', plural: null }],
  units: [{ id: 'gousse', singular: 'gousse', plural: 'gousses', symbol: null }],
};
const item = {
  id: 'row', detailsId: 'ail', quantity: '0,5', groupId: '', unitId: 'gousse',
  preposition: 'd’', additionalInfo: 'haché',
};

test('ingredient previews use French decimals, apostrophes, plurals and optional quantities', () => {
  assert.deepEqual(editorIngredientText(item, options), { amount: '1/2 gousse', description: 'd’ail haché' });
  assert.equal(editorIngredientText({ ...item, quantity: '2' }, options).amount, '2 gousses');
  assert.deepEqual(editorIngredientText({ ...item, quantity: '', unitId: '' }, options),
    { amount: '', description: 'ail haché' });
  assert.deepEqual(editorIngredientText({ ...item, detailsId: '', additionalInfo: '', preposition: '' }, options),
    { amount: '1/2 gousse', description: '' });
});

test('the editor requires a quantity for a unit and rejects malformed decimal inputs', () => {
  for (const quantity of ['', '-1', '1,2.3', '3g', '1e2', '1'.repeat(31)]) {
    assert.equal(ingredientSchema.safeParse({ ...item, quantity }).success, false, quantity);
  }
  for (const quantity of ['0,001', '1.25', '2']) {
    assert.equal(ingredientSchema.safeParse({ ...item, quantity }).success, true);
  }
  assert.ok(ingredientSchema.safeParse({ ...item, unitId: '', quantity: '' }).success);
});

test('checks cooking time boundaries and trims preparation steps before saving', () => {
  const info = { title: ' Ail ', slug: 'ail', categoryId: '' };
  for (const cookTime of ['', '0', '14400']) {
    assert.equal(informationSchema.parse({ ...info, cookTime }).title, 'Ail');
  }
  for (const cookTime of ['14401', '-1', '1.5']) {
    assert.equal(informationSchema.safeParse({ ...info, cookTime }).success, false);
  }
  const step = (content: string) => ({ steps: [{ id: 'a', content }] });
  assert.deepEqual(preparationSchema.parse(step(' Hacher. ')), step('Hacher.'));
  assert.equal(preparationSchema.safeParse(step('  ')).success, false);
  assert.equal(preparationSchema.safeParse(step('a'.repeat(10001))).success, false);
});
