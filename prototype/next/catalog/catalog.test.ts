import assert from 'node:assert/strict';
import { test } from 'node:test';
import { browseRecipes } from './browse.ts';
import { consolidateShoppingList, formatIngredient, parseShoppingList, type CatalogIngredient, type ShoppingRecipe } from './shopping.ts';

test('filters by category and searches titles without accents across the catalogue', () => {
  const salad = { title: 'Salade d’été', categorySlug: 'plats' };
  const pear = { title: 'Poire pochée', categorySlug: 'desserts' };
  assert.deepEqual(browseRecipes([salad, pear], '', 'desserts'), [pear]);
  assert.deepEqual(browseRecipes([salad, pear], "D'ete SALADE", 'desserts'), [salad]);
  assert.deepEqual(browseRecipes([salad, pear], 'absente', null), []);
});

const tomato: CatalogIngredient = {
  id: 'tomate-1', position: 0, quantity: '3', name: 'tomate', plural: 'tomates',
  detailsId: 'tomate', unitId: null, unitSingular: null, unitPlural: null, unitSymbol: null,
  groupId: null, preposition: null, additionalInfo: null,
};

test('keeps old shopping-list IDs and combines scaled quantities by ingredient and unit', () => {
  const legacy = '[{"id":"-firebase1","servingsNb":4},{"id":"-firebase2","servingsNb":2}]';
  const items = parseShoppingList(legacy);
  assert.deepEqual(items, [{ id: '-firebase1', servingsNb: 4 }, { id: '-firebase2', servingsNb: 2 }]);
  const recipe = { servings: '2', servingsUnit: 'personnes' };
  const recipes: ShoppingRecipe[] = [
    { ...recipe, id: '-firebase1', slug: 'salade', title: 'Salade', ingredients: [tomato] },
    { ...recipe, id: '-firebase2', slug: 'sauce', title: 'Sauce', ingredients: [
      { ...tomato, quantity: '4' },
      { ...tomato, quantity: '50', unitId: 'gramme', unitSymbol: 'g', preposition: 'de' },
      { ...tomato, quantity: null, additionalInfo: 'au goût' },
    ] },
  ];
  assert.deepEqual(consolidateShoppingList(items, recipes).map(item => item.text), [
    '10 tomates', '50 g de tomates', 'tomate au goût',
  ]);
  assert.deepEqual(parseShoppingList('{incomplet'), []);
  assert.equal(formatIngredient({ ...tomato, name: 'ail', preposition: "d'" }, 0.5), "1/2 d'ail");
});
