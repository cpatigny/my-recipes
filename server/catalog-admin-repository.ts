import 'server-only';
import type { CatalogEntry, CatalogKind } from '../catalog/admin-catalog.ts';
import { database, type Database } from './database.ts';

export function createCatalogAdminRepository(db: Database) {
  return {
    async list(kind: CatalogKind): Promise<CatalogEntry[]> {
      if (kind === 'units') {
        const rows = await db.ingredientUnit.findMany({ orderBy: [{ singular: 'asc' }, { id: 'asc' }] });
        return rows.map(({ id, singular, plural, symbol }) => ({ id, label: singular, secondary: plural, symbol }));
      }
      const orderBy = [{ name: 'asc' as const }, { id: 'asc' as const }];
      if (kind === 'categories') {
        const rows = await db.recipeCategory.findMany({ orderBy });
        return rows.map(({ id, name, slug }) => ({ id, label: name, secondary: slug, symbol: null }));
      }
      const rows = await db.ingredientDetail.findMany({ orderBy });
      return rows.map(({ id, name, plural }) => ({ id, label: name, secondary: plural, symbol: null }));
    },
    async save(kind: CatalogKind, { id, label, secondary, symbol }: CatalogEntry, creating: boolean) {
      const where = { id };
      if (kind === 'ingredients') {
        const data = { name: label, plural: secondary };
        if (!creating) return (await db.ingredientDetail.updateMany({ where, data })).count === 1;
        await db.ingredientDetail.create({ data: { id, ...data } });
      } else if (kind === 'categories') {
        if (!secondary) throw new Error('Missing category slug');
        const data = { name: label, slug: secondary };
        if (!creating) return (await db.recipeCategory.updateMany({ where, data })).count === 1;
        await db.recipeCategory.create({ data: { id, ...data } });
      } else {
        if (!secondary) throw new Error('Missing unit plural');
        const data = { singular: label, plural: secondary, symbol };
        if (!creating) return (await db.ingredientUnit.updateMany({ where, data })).count === 1;
        await db.ingredientUnit.create({ data: { id, ...data } });
      }
      return true;
    },
    async remove(kind: CatalogKind, id: string) {
      const where = { id };
      if (kind === 'ingredients') return (await db.ingredientDetail.deleteMany({ where })).count === 1;
      if (kind === 'units') return (await db.ingredientUnit.deleteMany({ where })).count === 1;
      // Keep detachment and revision changes atomic on the HTTP adapter.
      const removed = await db.$queryRaw<{ id: string }[]>`
        WITH detached AS (
          UPDATE recipes SET category_id = NULL, revision = revision + 1 WHERE category_id = ${id}
        ) DELETE FROM recipe_categories WHERE id = ${id} RETURNING id
      `;
      return removed.length === 1;
    },
  };
}

export function createNeonCatalogAdminRepository() {
  return createCatalogAdminRepository(database());
}
