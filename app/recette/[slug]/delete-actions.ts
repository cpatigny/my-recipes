'use server';

import { revalidatePath } from 'next/cache';
import { notFound, redirect } from 'next/navigation';
import { editRecipeSchema } from '../../../editor/recipe-draft';
import { requireAdmin } from '../../../server/catalog-auth';
import { usesNeonCatalog } from '../../../server/catalog-mode';
import { createNeonRecipeRepository } from '../../../server/recipe-repository';

export async function removeRecipe(target: { id: string; revision: number }) {
  if (!usesNeonCatalog()) notFound();
  await requireAdmin();
  const recipe = editRecipeSchema.safeParse(target);
  if (!recipe.success) return 'La recette à supprimer est invalide.';

  try {
    const removed = await createNeonRecipeRepository().remove(recipe.data.id, recipe.data.revision);
    if (!removed) return 'La recette a changé ou a déjà été supprimée. Recharge la page.';
  } catch {
    return 'Suppression indisponible. Réessaie dans un instant.';
  }

  revalidatePath('/');
  revalidatePath('/categorie/[slug]', 'page');
  revalidatePath('/recette/[slug]', 'page');
  redirect('/');
}
