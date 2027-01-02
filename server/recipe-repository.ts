import 'server-only';
import type { EditorOptions, RecipeDraft } from '../editor/recipe-draft.ts';
import type { ShoppingRecipe } from '../catalog/shopping.ts';
import { Prisma } from '../generated/prisma/client.ts';
import { database, type Database } from './database.ts';

export interface RecipeSummary {
  id: string;
  slug: string;
  title: string;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  cookTimeMinutes: number | null;
  servings: string;
  servingsUnit: string;
  photoVersion: string | null;
  photoKey: string | null;
  revision: number;
}

export interface RecipeDetail extends RecipeSummary {
  createdOn: string;
  groups: { id: string; name: string; position: number }[];
  ingredients: {
    id: string;
    position: number;
    quantity: string | null;
    name: string;
    plural: string | null;
    detailsId: string;
    unitId: string | null;
    unitSingular: string | null;
    unitPlural: string | null;
    unitSymbol: string | null;
    groupId: string | null;
    preposition: string | null;
    additionalInfo: string | null;
  }[];
  steps: { id: string; content: string; position: number }[];
}

export type CatalogEntry = Pick<RecipeSummary, 'id' | 'slug' | 'title' | 'categorySlug' | 'servings'> & {
  photoVersion: string | null;
};

interface CatalogSnapshot {
  recipes: CatalogEntry[];
  categories: { slug: string; name: string }[];
}

const photoVersion = Prisma.sql`left(encode(sha256(convert_to(r.photo_key, 'UTF8')), 'hex'), 32)`;

const summaryColumns = Prisma.sql`
  r.id, r.slug, r.title, r.category_id AS "categoryId",
  c.name AS "categoryName", c.slug AS "categorySlug",
  r.cook_time_minutes AS "cookTimeMinutes", r.servings,
  r.servings_unit AS "servingsUnit", r.photo_key AS "photoKey", ${photoVersion} AS "photoVersion", r.revision
`;

const ingredientsColumn = Prisma.sql`
  COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'id', i.id, 'position', i.position, 'quantity', i.quantity::text,
      'detailsId', i.details_id, 'unitId', i.unit_id, 'groupId', i.group_id,
      'unitSingular', u.singular, 'unitPlural', u.plural, 'unitSymbol', u.symbol,
      'name', d.name, 'plural', d.plural, 'preposition', i.preposition,
      'additionalInfo', i.additional_info
    ) ORDER BY i.position, i.id)
    FROM recipe_ingredients i
    JOIN ingredient_details d ON d.id = i.details_id
    LEFT JOIN ingredient_units u ON u.id = i.unit_id
    WHERE i.recipe_id = r.id
  ), '[]') AS ingredients
`;

export function createRecipeRepository(db: Database) {
  return {
    async remove(id: string, revision: number) {
      const result = await db.recipe.deleteMany({ where: { id, revision } });
      return result.count === 1;
    },
    listShoppingRecipes: (ids: string[]) => db.$queryRaw<ShoppingRecipe[]>`
      SELECT r.id, r.slug, r.title, r.servings, r.servings_unit AS "servingsUnit",
        ${photoVersion} AS "photoVersion", ${ingredientsColumn}
      FROM recipes r
      WHERE r.id IN (SELECT jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb))
    `,
    async editorState(id: string) {
      return db.recipe.findUnique({ where: { id }, select: { revision: true, photoKey: true } });
    },
    async editorOptions(): Promise<EditorOptions> {
      const [categories, ingredients, units] = await Promise.all([
        db.recipeCategory.findMany({ select: { id: true, name: true }, orderBy: [{ name: 'asc' }, { id: 'asc' }] }),
        db.ingredientDetail.findMany({ orderBy: [{ name: 'asc' }, { id: 'asc' }] }),
        db.ingredientUnit.findMany({ orderBy: [{ singular: 'asc' }, { id: 'asc' }] }),
      ]);
      return { categories, ingredients, units };
    },
    async save(id: string, revision: number | null, draft: RecipeDraft, photoKey: string | null) {
      const recipe = {
        slug: draft.slug,
        title: draft.title,
        category_id: draft.categoryId || null,
        cook_time_minutes: draft.cookTime === '' ? null : Number(draft.cookTime),
        servings: draft.servings,
        servings_unit: draft.servingsUnit,
        photo_key: photoKey,
      };
      const groups = draft.groups.map((group, position) => ({ ...group, position }));
      const ingredients = draft.ingredients.map((ingredient, position) => ({
        id: ingredient.id,
        position,
        quantity: ingredient.quantity.replace(',', '.') || null,
        details_id: ingredient.detailsId,
        group_id: ingredient.groupId || null,
        unit_id: ingredient.unitId || null,
        preposition: ingredient.preposition || null,
        additional_info: ingredient.additionalInfo || null,
      }));
      const steps = draft.steps.map((step, position) => ({ ...step, position }));

      await db.$queryRaw`SELECT public.save_recipe(
        ${id}, ${revision}::integer, ${JSON.stringify(recipe)}::jsonb, ${JSON.stringify(groups)}::jsonb,
        ${JSON.stringify(ingredients)}::jsonb, ${JSON.stringify(steps)}::jsonb
      )::text`;
    },
    async findVersionedPhoto(id: string, version: string): Promise<string | null> {
      const [recipe] = await db.$queryRaw<{ photo_key: string }[]>`
        SELECT r.photo_key FROM recipes r WHERE r.id = ${id} AND ${photoVersion} = ${version}
      `;
      return recipe?.photo_key ?? null;
    },
    async findPhotoKey(slug: string): Promise<string | null> {
      const recipe = await db.recipe.findUnique({ where: { slug }, select: { photoKey: true } });
      return recipe?.photoKey ?? null;
    },
    async catalog() {
      const [snapshot] = await db.$queryRaw<CatalogSnapshot[]>`
        SELECT COALESCE((
          SELECT jsonb_agg(jsonb_build_object(
            'id', r.id, 'slug', r.slug, 'title', r.title, 'servings', r.servings,
            'categorySlug', c.slug, 'photoVersion', ${photoVersion}
          ) ORDER BY r.created_at DESC, r.id)
          FROM recipes r LEFT JOIN recipe_categories c ON c.id = r.category_id
        ), '[]') AS recipes,
        COALESCE((
          SELECT jsonb_agg(jsonb_build_object('name', name, 'slug', slug) ORDER BY name, slug)
          FROM recipe_categories
        ), '[]') AS categories
      `;
      return snapshot;
    },
    async findBySlug(slug: string): Promise<RecipeDetail | null> {
      const [recipe] = await db.$queryRaw<RecipeDetail[]>`
        SELECT ${summaryColumns}, (r.created_at AT TIME ZONE 'Europe/Paris')::date::text AS "createdOn",
          COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object('id', g.id, 'name', g.name, 'position', g.position)
              ORDER BY g.position, g.id
            )
            FROM recipe_groups g WHERE g.recipe_id = r.id
          ), '[]') AS groups,
          ${ingredientsColumn},
          COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object('id', s.id, 'content', s.content, 'position', s.position)
              ORDER BY s.position, s.id
            )
            FROM recipe_steps s WHERE s.recipe_id = r.id
          ), '[]') AS steps
        FROM recipes r
        LEFT JOIN recipe_categories c ON c.id = r.category_id
        WHERE r.slug = ${slug}
      `;
      return recipe ?? null;
    },
  };
}

export function createNeonRecipeRepository(databaseUrl = process.env.DATABASE_URL) {
  return createRecipeRepository(database(databaseUrl));
}
