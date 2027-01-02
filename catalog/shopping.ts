import type { RecipeDetail } from '../server/recipe-repository.ts';

export type CatalogIngredient = RecipeDetail['ingredients'][number];

export interface ShoppingItem {
  id: string;
  servingsNb: number;
}

export interface ShoppingRecipe {
  id: string;
  slug: string;
  title: string;
  servings: string;
  servingsUnit: string;
  photoRevision?: number | null;
  ingredients: CatalogIngredient[];
}

export const shoppingStorageKey = 'shopping-list';

export function parseShoppingList(raw: string): ShoppingItem[] {
  if (!raw) return [];
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];

  const items = new Map<string, ShoppingItem>();
  for (const candidate of value) {
    if (!candidate || typeof candidate.id !== 'string' || !candidate.id) continue;
    // The Firebase version serialized Number('2 à 3') as JSON null.
    const servingsNb = candidate.servingsNb === null ? 0 : candidate.servingsNb;
    if (typeof servingsNb !== 'number' || !Number.isFinite(servingsNb) || servingsNb < 0) continue;
    items.set(candidate.id, { id: candidate.id, servingsNb });
  }
  return [...items.values()];
}

export function servingCount(text: string) {
  const value = Number(text.trim().replace(',', '.'));
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function servingRatio(base: string, selected: number) {
  const count = servingCount(base);
  return count && selected > 0 ? selected / count : 1;
}

const quantityFormat = new Intl.NumberFormat('fr-FR', { maximumSignificantDigits: 12, useGrouping: false });

type IngredientText = Pick<CatalogIngredient,
  'quantity' | 'name' | 'plural' | 'unitSymbol' | 'unitPlural' | 'unitSingular' | 'preposition' | 'additionalInfo'
>;

export function formatIngredientParts(ingredient: IngredientText, quantity = Number(ingredient.quantity)) {
  const plural = quantity >= 2;
  const name = plural && ingredient.plural ? ingredient.plural : ingredient.name;
  const unit = ingredient.unitSymbol || (plural ? ingredient.unitPlural : ingredient.unitSingular);
  const preposition = ingredient.preposition?.trim();
  const nameWithPreposition = preposition
    ? `${preposition}${/['’]$/.test(preposition) ? '' : ' '}${name}`
    : name;

  const amount = quantity
    ? [quantity === 0.25 ? '1/4' : quantity === 0.5 ? '1/2' : quantityFormat.format(quantity), unit].filter(Boolean).join(' ')
    : '';
  const description = [quantity ? nameWithPreposition : name, ingredient.additionalInfo].filter(Boolean).join(' ');
  return { amount, description };
}

export function formatIngredient(ingredient: CatalogIngredient, quantity = Number(ingredient.quantity)) {
  const { amount, description } = formatIngredientParts(ingredient, quantity);
  return [amount, description].filter(Boolean).join(' ');
}

export function consolidateShoppingList(items: ShoppingItem[], recipes: ShoppingRecipe[]) {
  const recipesById = new Map(recipes.map(recipe => [recipe.id, recipe]));
  const lines = new Map<string, { ingredient: CatalogIngredient; quantity: number }>();
  for (const item of items) {
    const recipe = recipesById.get(item.id);
    if (!recipe) continue;
    const ratio = servingRatio(recipe.servings, item.servingsNb);
    for (const ingredient of recipe.ingredients) {
      const key = JSON.stringify([
        ingredient.detailsId, ingredient.unitId, ingredient.additionalInfo, ingredient.quantity === null,
      ]);
      const quantity = Number(ingredient.quantity) * ratio;
      const line = lines.get(key);
      if (line) line.quantity += quantity;
      else lines.set(key, { ingredient, quantity });
    }
  }
  return [...lines].map(([key, { ingredient, quantity }]) => {
    const parts = formatIngredientParts(ingredient, quantity);
    return { key, ...parts, text: [parts.amount, parts.description].filter(Boolean).join(' ') };
  });
}
