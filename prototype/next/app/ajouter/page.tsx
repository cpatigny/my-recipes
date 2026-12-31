import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { requireAdmin } from '../../server/catalog-auth';
import { usesNeonCatalog } from '../../server/catalog-mode';
import { createNeonRecipeRepository } from '../../server/recipe-repository';
import { RecipeEditor } from '../recipe-editor';
import { saveRecipe } from './actions';

export const metadata: Metadata = { title: 'Ajouter une recette' };

export default async function AddRecipePage() {
  await connection();
  if (!usesNeonCatalog()) notFound();
  await requireAdmin();
  const options = await createNeonRecipeRepository().editorOptions();
  return (
    <>
      <h1>Ajouter une recette</h1>
      <RecipeEditor options={options} action={saveRecipe.bind(null, null)} />
    </>
  );
}
