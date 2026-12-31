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

test('preserves legacy baskets of recipes with free-text servings without scaling ingredients', () => {
  const items = parseShoppingList('[{"id":"-legacy","servingsNb":null}]');
  assert.deepEqual(items, [{ id: '-legacy', servingsNb: 0 }]);
  const recipe = {
    id: '-legacy', slug: 'salade', title: 'Salade', servings: '2 à 3', servingsUnit: 'personnes',
    ingredients: [tomato],
  };
  assert.deepEqual(consolidateShoppingList(items, [recipe]).map(item => item.text), ['3 tomates']);
});

test('preserves small decimal quantities before and after scaling', () => {
  const salt = {
    ...tomato, name: 'sel', quantity: '0.004', unitSymbol: 'kg', preposition: 'de',
  };
  assert.equal(formatIngredient(salt), '0,004 kg de sel');
  const recipe = {
    id: '-soupe', slug: 'soupe', title: 'Soupe', servings: '8', servingsUnit: 'bols',
    ingredients: [salt],
  };
  assert.deepEqual(consolidateShoppingList(
    [{ id: recipe.id, servingsNb: 1 }], [recipe],
  ).map(item => item.text), ['0,0005 kg de sel']);
});
