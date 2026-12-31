'use server';

import { z } from 'zod';
import { getAdminUser } from '../../server/admin-auth';
import { usesNeonCatalog } from '../../server/catalog-mode';
import { createNeonRecipeRepository } from '../../server/recipe-repository';

const idsSchema = z.array(z.string().min(1).max(200)).max(500);

export async function loadShoppingRecipes(value: unknown) {
  if (!usesNeonCatalog() || !await getAdminUser()) return null;
  const ids = idsSchema.safeParse(value);
  if (!ids.success) return null;
  if (ids.data.length === 0) return [];
  return createNeonRecipeRepository().listShoppingRecipes(ids.data);
}
