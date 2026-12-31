import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { requireAdmin } from '../../../server/admin-auth';
import { usesNeonCatalog } from '../../../server/catalog-mode';
import { createNeonRecipeRepository } from '../../../server/recipe-repository';
import { catalogPhoto, formatIngredient, RecipeImage, RecipeMeta } from '../../recipe-presentation';
import { recipes } from '../../recipes';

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
      title: recipe.title,
      meta: [`${recipe.minutes} min`, `${recipe.servings} personnes`],
      photo: { src: recipe.image, alt: recipe.imageAlt },
      ingredients: recipe.ingredients.map(text => ({ id: text, text })),
      groups: [],
      steps: recipe.steps.map(content => ({ id: content, content })),
    };
  }

  await requireAdmin();
  const recipe = await createNeonRecipeRepository().findBySlug(slug);
  if (!recipe) notFound();

  const ingredients = recipe.ingredients.map(ingredient => ({
    id: ingredient.id,
    groupId: ingredient.groupId,
    text: formatIngredient(ingredient),
  }));
  return {
    title: recipe.title,
    meta: [
      recipe.categoryName,
      recipe.cookTimeMinutes === null ? null : `${recipe.cookTimeMinutes} min`,
      `${recipe.servings} ${recipe.servingsUnit}`.trim(),
    ],
    photo: recipe.photoKey ? catalogPhoto(recipe.slug) : null,
    ingredients: ingredients.filter(ingredient => ingredient.groupId === null),
    groups: recipe.groups.map(group => ({
      id: group.id,
      name: group.name,
      ingredients: ingredients.filter(ingredient => ingredient.groupId === group.id),
    })),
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

export default async function RecipePage({ params }: Props) {
  await connection();
  const { slug } = await params;
  const recipe = await loadRecipe(slug);

  return (
    <article>
      <Link href="/" className="back-link">
        <span aria-hidden="true">←</span> Toutes les recettes
      </Link>
      {usesNeonCatalog() && (
        <p><Link href={`/modifier/${encodeURIComponent(slug)}`} className="recipe-link">Modifier la recette</Link></p>
      )}
      <h1 className="recipe-title">{recipe.title}</h1>
      <RecipeMeta values={recipe.meta} />
      {recipe.photo && <RecipeImage photo={recipe.photo} detail />}
      <div className="recipe-details">
        <section>
          <h2>Ingrédients</h2>
          <IngredientList ingredients={recipe.ingredients} />
          {recipe.groups.map(group => (
            <div key={group.id}>
              <h3>{group.name}</h3>
              <IngredientList ingredients={group.ingredients} />
            </div>
          ))}
        </section>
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
