type RecordMap = Record<string, unknown>;

export interface RecipePhoto {
  recipeId: string;
  sourceName: string;
}

function record(value: unknown, path: string): RecordMap {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${path}: expected an object`);
  }
  return value as RecordMap;
}

function rows<T>(value: unknown, path: string, map: (id: string, row: RecordMap, path: string) => T) {
  if (value == null) return [];
  return Object.entries(record(value, path)).map(([id, row]) => {
    const rowPath = `${path}/${id}`;
    return map(id, record(row, rowPath), rowPath);
  });
}

function string(value: unknown, path: string) {
  if (typeof value !== 'string' || value.includes('\0')) {
    throw new Error(`${path}: expected text without null characters`);
  }
  return value;
}

function number(value: unknown, path: string) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${path}: expected a finite number`);
  }
  return value;
}

function optional<T>(value: unknown, parse: (value: unknown, path: string) => T, path: string) {
  return value == null || value === false ? null : parse(value, path);
}

export function readFirebaseSnapshot(snapshot: unknown) {
  const root = record(snapshot, 'snapshot');
  if (!root.recipes) throw new Error('Missing recipes collection in the snapshot');
  const photos: RecipePhoto[] = [];

  const categories = rows(root.categories, 'categories', (id, row, path) => ({
    id,
    name: string(row.name, `${path}/name`),
    slug: string(row.slug, `${path}/slug`),
  }));
  const details = rows(root.ingredients, 'ingredients', (id, row, path) => ({
    id,
    name: string(row.name, `${path}/name`),
    plural: optional(row.plural, string, `${path}/plural`),
  }));
  const units = rows(root.units, 'units', (id, row, path) => ({
    id,
    singular: string(row.singular, `${path}/singular`),
    plural: string(row.plural, `${path}/plural`),
    symbol: optional(row.symbol, string, `${path}/symbol`),
  }));
  const entries = rows(root.recipes, 'recipes', (id, row, path) => {
    const sourceName = optional(row.imageName, string, `${path}/imageName`);
    if (sourceName) photos.push({ recipeId: id, sourceName });

    return {
      recipe: {
        id,
        slug: string(row.slug, `${path}/slug`),
        title: string(row.title, `${path}/title`),
        category_id: optional(row.categoryId, string, `${path}/categoryId`),
        cook_time_minutes: optional(row.cookTimeInMins, number, `${path}/cookTimeInMins`),
        servings: string(row.nbServings, `${path}/nbServings`),
        servings_unit: string(row.servingsUnit, `${path}/servingsUnit`),
        created_at: new Date(number(row.createdAt, `${path}/createdAt`)).toISOString(),
        photo_key: null as string | null,
      },
      groups: rows(row.groups, `${path}/groups`, (groupId, group, groupPath) => ({
        recipe_id: id,
        id: groupId,
        name: string(group.name, `${groupPath}/name`),
        position: number(group.position, `${groupPath}/position`),
      })),
      ingredients: rows(row.ingredients, `${path}/ingredients`, (ingredientId, ingredient, ingredientPath) => ({
        recipe_id: id,
        id: ingredientId,
        position: number(ingredient.position, `${ingredientPath}/position`),
        quantity: optional(ingredient.quantity, number, `${ingredientPath}/quantity`),
        details_id: string(ingredient.detailsId, `${ingredientPath}/detailsId`),
        unit_id: optional(ingredient.unitId, string, `${ingredientPath}/unitId`),
        group_id: optional(ingredient.groupId, string, `${ingredientPath}/groupId`),
        preposition: optional(ingredient.preposition, string, `${ingredientPath}/preposition`),
        additional_info: optional(ingredient.additionalInfo, string, `${ingredientPath}/additionalInfo`),
      })),
      steps: rows(row.steps, `${path}/steps`, (stepId, step, stepPath) => ({
        recipe_id: id,
        id: stepId,
        position: number(step.position, `${stepPath}/position`),
        content: string(step.content, `${stepPath}/content`),
      })),
    };
  });
  if (!entries.length) throw new Error('The recipes collection is empty');

  return {
    photos,
    tables: {
      recipe_categories: categories,
      ingredient_details: details,
      ingredient_units: units,
      recipes: entries.map(entry => entry.recipe),
      recipe_groups: entries.flatMap(entry => entry.groups),
      recipe_ingredients: entries.flatMap(entry => entry.ingredients),
      recipe_steps: entries.flatMap(entry => entry.steps),
    },
  };
}
