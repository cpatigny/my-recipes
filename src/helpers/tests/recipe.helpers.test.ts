import { faker } from '@faker-js/faker';
import { getMockRecipes } from '../../tests-utils/mocks/recipes.mock';
import { RecipeIngredient, RecipeIngredients } from '../../types/recipe';
import { ShoppingListRecipeWithId } from '../../types/shoppingList';
import {
  getCookTimeText,
  getIngredientList,
  getRecipeBySlug,
  getServingRatio,
  searchMatchingRecipes,
} from '../recipe.helpers';

describe('getRecipeBySlug', () => {
  test('should return the matching recipe', () => {
    const recipes = getMockRecipes(15);
    const recipeKey = Object.keys(recipes)[3];

    if (!recipeKey) return;

    const recipe = recipes[recipeKey];
    if (!recipe) return;

    const matchingRecipe = getRecipeBySlug(recipe.slug, recipes);
    if (!matchingRecipe) {
      throw new Error('Expected matching recipe but got null instead');
    }

    expect(matchingRecipe.id).toBe(recipeKey);
  });

  test('should return null if no matching recipe', () => {
    const recipes = getMockRecipes(10);
    const matchingRecipe = getRecipeBySlug('123456789', recipes);
    expect(matchingRecipe).toBeNull();
  });
});

describe('searchMatchingRecipes', () => {
  test('should return matching recipes', () => {
    const recipes = getMockRecipes(30);
    const recipeKey = Object.keys(recipes)[5];

    if (!recipeKey) return;

    const recipe = recipes[recipeKey];
    if (!recipe) return;

    const matchingRecipes = searchMatchingRecipes(recipe.title, recipes);
    if (!matchingRecipes) {
      throw new Error('Expected at least 1 matching recipe but got 0');
    }

    expect(Object.keys(matchingRecipes).length).toBeGreaterThanOrEqual(1);
  });

  test('should return null if no matching recipes', () => {
    const recipes = getMockRecipes(30);
    const random = faker.string.nanoid();
    const matchingRecipes = searchMatchingRecipes(random, recipes);
    expect(matchingRecipes).toBeNull();
  });
});

describe('getCookTimeText', () => {
  test('should return correct text', () => {
    expect(getCookTimeText(75)).toBe('1h15');
  });

  test('should only return minutes if hours is not needed', () => {
    expect(getCookTimeText(10)).toBe('10min');
  });

  test('should return minutes with two digits when hour number is present', () => {
    expect(getCookTimeText(65)).toBe('1h05');
  });
});

describe('getServingRatio', () => {
  test.each([
    [2, '2', 1],
    [6, '2', 3],
    [1, '4', 0.25],
  ])(
    'scales %i requested portions from %s original portions',
    (requested, original, ratio) => {
      expect(getServingRatio(requested, original)).toBe(ratio);
    },
  );

  test('returns no ratio when the recipe has no serving count', () => {
    expect(getServingRatio(2)).toBeUndefined();
  });
});

describe('getIngredientList', () => {
  const tomatoes: RecipeIngredient = {
    detailsId: 'tomato',
    quantity: 3,
    unitId: false,
    groupId: false,
    additionalInfo: false,
    preposition: false,
    position: 0,
  };

  const shoppingRecipe = (
    id: string,
    ingredients: RecipeIngredients,
    shoppingListServingsNb = 2,
  ): ShoppingListRecipeWithId => ({
    id,
    title: id,
    slug: id,
    categoryId: false,
    imageName: false,
    cookTimeInMins: false,
    createdAt: 0,
    nbServings: '2',
    servingsUnit: 'personnes',
    steps: {},
    ingredients,
    shoppingListServingsNb,
  });

  test('returns an empty list when there are no recipes', () => {
    expect(getIngredientList([])).toEqual([]);
  });

  test('scales quantities per recipe before summing compatible ingredients', () => {
    const recipes = [
      shoppingRecipe('salad', { first: tomatoes }, 4),
      shoppingRecipe('sauce', { second: { ...tomatoes, quantity: 4 } }, 1),
    ];

    expect(getIngredientList(recipes)).toMatchObject([
      { detailsId: 'tomato', quantity: 8 },
    ]);
    expect(recipes[0]?.ingredients.first?.quantity).toBe(3);
    expect(recipes[1]?.ingredients.second?.quantity).toBe(4);
  });

  test('sums compatible ingredients even when their keys match across recipes', () => {
    const recipes = [
      shoppingRecipe('salad', { tomatoes }),
      shoppingRecipe('sauce', { tomatoes: { ...tomatoes, quantity: 4 } }),
    ];

    expect(getIngredientList(recipes)).toMatchObject([{ quantity: 7 }]);
  });

  test('keeps distinct rows when equal keys refer to different ingredient units', () => {
    const recipes = [
      shoppingRecipe('salad', { tomatoes }),
      shoppingRecipe('sauce', { tomatoes: { ...tomatoes, unitId: 'gram' } }),
    ];

    const ingredients = getIngredientList(recipes);
    expect(ingredients).toHaveLength(2);
    expect(new Set(ingredients.map(ingredient => ingredient.id)).size).toBe(2);
  });

  test('preserves different units and combines matching preparation notes', () => {
    const chopped = { ...tomatoes, additionalInfo: 'hachées' };
    const recipes = [
      shoppingRecipe('salad', { whole: tomatoes }),
      shoppingRecipe('sauce', { chopped }),
      shoppingRecipe('soup', {
        choppedAgain: { ...chopped, quantity: 2 },
        weighed: { ...tomatoes, unitId: 'gram', quantity: 100 },
      }),
    ];

    const ingredients = getIngredientList(recipes);
    expect(ingredients).toHaveLength(3);
    expect(ingredients).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          quantity: 3,
          unitId: false,
          additionalInfo: false,
        }),
        expect.objectContaining({
          quantity: 5,
          unitId: false,
          additionalInfo: 'hachées',
        }),
        expect.objectContaining({
          quantity: 100,
          unitId: 'gram',
          additionalInfo: false,
        }),
      ]),
    );
  });

  test.each([true, false])(
    'keeps unquantified ingredients alongside the measured total (unquantified first: %s)',
    unquantifiedFirst => {
      const unquantified = shoppingRecipe('garnish', {
        garnish: { ...tomatoes, quantity: false },
      });
      const quantified = shoppingRecipe('salad', { tomatoes });
      const recipes = unquantifiedFirst
        ? [unquantified, quantified]
        : [quantified, unquantified];

      expect(
        getIngredientList(recipes).map(ingredient => ingredient.quantity),
      ).toEqual(expect.arrayContaining([false, 3]));
    },
  );
});
