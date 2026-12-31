import 'server-only';
import { neon } from '@neondatabase/serverless';

type Query = <Row>(statement: string, parameters?: string[]) => Promise<Row[]>;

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
  photoKey: string | null;
}

export interface RecipeDetail extends RecipeSummary {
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

const summaryColumns = `
  r.id, r.slug, r.title, r.category_id AS "categoryId",
  c.name AS "categoryName", c.slug AS "categorySlug",
  r.cook_time_minutes AS "cookTimeMinutes", r.servings,
  r.servings_unit AS "servingsUnit", r.photo_key AS "photoKey"
`;

export function createRecipeRepository(query: Query) {
  return {
    async findPhotoKey(slug: string): Promise<string | null> {
      const [recipe] = await query<{ photo_key: string | null }>(
        'SELECT photo_key FROM recipes WHERE slug = $1',
        [slug],
      );
      return recipe?.photo_key ?? null;
    },
    list: () => query<RecipeSummary>(`
      SELECT ${summaryColumns}
      FROM recipes r
      LEFT JOIN recipe_categories c ON c.id = r.category_id
      ORDER BY r.created_at DESC, r.id
    `),
    async findBySlug(slug: string): Promise<RecipeDetail | null> {
      const [recipe] = await query<RecipeDetail>(`
        SELECT ${summaryColumns},
          COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object('id', g.id, 'name', g.name, 'position', g.position)
              ORDER BY g.position, g.id
            )
            FROM recipe_groups g WHERE g.recipe_id = r.id
          ), '[]') AS groups,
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
          ), '[]') AS ingredients,
          COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object('id', s.id, 'content', s.content, 'position', s.position)
              ORDER BY s.position, s.id
            )
            FROM recipe_steps s WHERE s.recipe_id = r.id
          ), '[]') AS steps
        FROM recipes r
        LEFT JOIN recipe_categories c ON c.id = r.category_id
        WHERE r.slug = $1
      `, [slug]);
      return recipe ?? null;
    },
  };
}

export function createNeonRecipeRepository(databaseUrl = process.env.DATABASE_URL) {
  if (!databaseUrl) throw new Error('DATABASE_URL is required for the Neon recipe repository');

  const sql = neon(databaseUrl);
  return createRecipeRepository(async <Row>(statement: string, parameters: string[] = []) => {
    return await sql.query(statement, parameters) as Row[];
  });
}
