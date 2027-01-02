import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { requireAdmin } from '../../../server/catalog-auth';
import { usesNeonCatalog } from '../../../server/catalog-mode';
import { createNeonRecipeRepository } from '../../../server/recipe-repository';
import { saveRecipe } from '../../ajouter/actions';
import { RecipeEditor } from '../../recipe-editor';
import { catalogPhoto } from '../../recipe-presentation';
import { EditorHeading } from '../../editor-heading';
import { Container } from '../../ui/container';

export const metadata: Metadata = { title: 'Modifier la recette' };

export default async function EditRecipePage({ params }: PageProps<'/modifier/[slug]'>) {
  await connection();
  if (!usesNeonCatalog()) notFound();
  await requireAdmin();
  const repository = createNeonRecipeRepository();
  const { slug } = await params;
  const [recipe, options] = await Promise.all([repository.findBySlug(slug), repository.editorOptions()]);
  if (!recipe) notFound();

  return (
    <Container type="admin" className="admin-screen editor-screen">
      <EditorHeading title="Modifier la recette" back={`/recette/${encodeURIComponent(recipe.slug)}`} />
      <RecipeEditor
        key={recipe.id}
        options={options}
        action={saveRecipe.bind(null, { id: recipe.id, revision: recipe.revision })}
        currentPhoto={recipe.photoVersion ? catalogPhoto(recipe.id, recipe.photoVersion).src : undefined}
        initial={{
          title: recipe.title,
          slug: recipe.slug,
          categoryId: recipe.categoryId ?? '',
          cookTime: recipe.cookTimeMinutes?.toString() ?? '',
          servings: recipe.servings,
          servingsUnit: recipe.servingsUnit,
          groups: recipe.groups.map(({ id, name }) => ({ id, name })),
          ingredients: recipe.ingredients.map(item => ({
            id: item.id,
            detailsId: item.detailsId,
            unitId: item.unitId ?? '',
            groupId: item.groupId ?? '',
            quantity: item.quantity ?? '',
            preposition: item.preposition ?? '',
            additionalInfo: item.additionalInfo ?? '',
          })),
          steps: recipe.steps.map(({ id, content }) => ({ id, content })),
          removePhoto: false,
        }}
      />
    </Container>
  );
}
