import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { categoryHref } from '../../../catalog/browse';
import { requireCatalogUser } from '../../../server/catalog-auth';
import { usesNeonCatalog } from '../../../server/catalog-mode';
import { createNeonRecipeRepository } from '../../../server/recipe-repository';
import { RecipeIngredients } from '../../recipe-ingredients';
import { catalogPhoto, RecipeImage, RecipeMeta } from '../../recipe-presentation';
import { recipes } from '../../recipes';
import { DeleteRecipeForm } from './delete-recipe-form';

type Props = PageProps<'/recette/[slug]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (usesNeonCatalog()) return { title: 'Recette' };
  const { slug } = await params;
  const recipe = recipes.find(recipe => recipe.slug === slug);
  return recipe ? { title: recipe.title, description: recipe.description } : {};
}

async function loadRecipe(slug: string) {
  if (!usesNeonCatalog()) {
    const recipe = recipes.find(recipe => recipe.slug === slug);
    if (!recipe) notFound();

    return {
      privateRecipe: null,
      canEdit: false,
      categorySlug: null,
      title: recipe.title,
      meta: [`${recipe.minutes} min`, `${recipe.servings} personnes`],
      photo: { src: recipe.image, alt: recipe.imageAlt },
      ingredients: recipe.ingredients.map(text => ({ id: text, text })),
      steps: recipe.steps.map(content => ({ id: content, content })),
    };
  }

  const user = await requireCatalogUser();
  const recipe = await createNeonRecipeRepository().findBySlug(slug);
  if (!recipe) notFound();

  return {
    privateRecipe: {
      id: recipe.id,
      revision: recipe.revision,
      servings: recipe.servings,
      servingsUnit: recipe.servingsUnit,
      ingredients: recipe.ingredients,
      groups: recipe.groups,
    },
    canEdit: user.role === 'admin',
    categorySlug: recipe.categorySlug,
    title: recipe.title,
    meta: [
      recipe.categoryName,
      recipe.cookTimeMinutes === null ? null : `${recipe.cookTimeMinutes} min`,
      `${recipe.servings} ${recipe.servingsUnit}`.trim(),
    ],
    photo: recipe.photoKey ? catalogPhoto(recipe.slug, recipe.revision) : null,
    ingredients: [],
    steps: recipe.steps,
  };
}

function IngredientList({ ingredients }: { ingredients: { id: string; text: string }[] }) {
  if (ingredients.length === 0) return null;
  return (
    <ul>
      {ingredients.map(ingredient => <li key={ingredient.id}>{ingredient.text}</li>)}
    </ul>
  );
}

export default async function RecipePage({ params, searchParams }: Props) {
  await connection();
  const { slug } = await params;
  const recipe = await loadRecipe(slug);
  const { categorie } = await searchParams;
  const fromCategory = recipe.categorySlug && categorie === recipe.categorySlug ? recipe.categorySlug : null;

  return (
    <article>
      <Link href={fromCategory ? categoryHref(fromCategory) : '/'} className="back-link">
        <span aria-hidden="true">←</span> {fromCategory ? 'Retour à la catégorie' : 'Toutes les recettes'}
      </Link>
      {recipe.canEdit && (
        <p><Link href={`/modifier/${encodeURIComponent(slug)}`} className="recipe-link">Modifier la recette</Link></p>
      )}
      {recipe.canEdit && recipe.privateRecipe && <DeleteRecipeForm id={recipe.privateRecipe.id}
        revision={recipe.privateRecipe.revision} title={recipe.title} />}
      <h1 className="recipe-title">{recipe.title}</h1>
      <RecipeMeta values={recipe.meta} />
      {recipe.photo && <RecipeImage photo={recipe.photo} detail />}
      <div className="recipe-details">
        {recipe.privateRecipe
          ? <RecipeIngredients key={recipe.privateRecipe.id} recipe={recipe.privateRecipe} groups={recipe.privateRecipe.groups} />
          : <section>
              <h2>Ingrédients</h2>
              <IngredientList ingredients={recipe.ingredients} />
            </section>}
        <section>
          <h2>Préparation</h2>
          <ol>
            {recipe.steps.map(step => (
              <li key={step.id}>
                <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>{step.content}</ReactMarkdown>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </article>
  );
}
