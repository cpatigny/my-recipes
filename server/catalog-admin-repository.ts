import 'server-only';
import type { CatalogEntry, CatalogKind } from '../catalog/admin-catalog.ts';
import { createNeonQuery, type Query } from './database.ts';

const tables = {
  categories: { table: 'recipe_categories', label: 'name', secondary: 'slug' },
  ingredients: { table: 'ingredient_details', label: 'name', secondary: 'plural' },
  units: { table: 'ingredient_units', label: 'singular', secondary: 'plural' },
} as const;

export function createCatalogAdminRepository(query: Query) {
  return {
    list(kind: CatalogKind) {
      const { table, label, secondary } = tables[kind];
      const symbol = kind === 'units' ? 'symbol' : 'NULL::text';
      return query<CatalogEntry>(`
        SELECT id, ${label} AS label, ${secondary} AS secondary, ${symbol} AS symbol
        FROM ${table} ORDER BY ${label}, id
      `);
    },
    async save(kind: CatalogKind, entry: CatalogEntry, creating: boolean) {
      const { table, label, secondary } = tables[kind];
      const parameters = [entry.id, entry.label, entry.secondary];
      if (kind === 'units') parameters.push(entry.symbol);
      const symbolColumn = kind === 'units' ? ', symbol' : '';
      const symbolValue = kind === 'units' ? ', $4' : '';
      const symbolUpdate = kind === 'units' ? ', symbol = $4' : '';
      const sql = creating
        ? `INSERT INTO ${table} (id, ${label}, ${secondary}${symbolColumn})
           VALUES ($1, $2, $3${symbolValue}) RETURNING id`
        : `UPDATE ${table} SET ${label} = $2, ${secondary} = $3${symbolUpdate}
           WHERE id = $1 RETURNING id`;
      return (await query<{ id: string }>(sql, parameters)).length === 1;
    },
    async remove(kind: CatalogKind, id: string) {
      const { table } = tables[kind];
      const sql = kind === 'categories'
        ? `WITH detached AS (
             UPDATE recipes SET category_id = NULL, revision = revision + 1 WHERE category_id = $1
           ) DELETE FROM recipe_categories WHERE id = $1 RETURNING id`
        : `DELETE FROM ${table} WHERE id = $1 RETURNING id`;
      return (await query<{ id: string }>(sql, [id])).length === 1;
    },
  };
}

export function createNeonCatalogAdminRepository() {
  return createCatalogAdminRepository(createNeonQuery());
}
