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
import { catalogPhoto, RecipeImage } from '../../recipe-presentation';
import { recipes } from '../../recipes';
import { DeleteRecipeForm } from './delete-recipe-form';
import { CopyRecipeLink } from './copy-recipe-link';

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
      cookTime: `${recipe.minutes}min`,
      createdOn: null,
      categoryName: null,
      servings: `${recipe.servings} personnes`,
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
    cookTime: recipe.cookTimeMinutes === null ? null : recipe.cookTimeMinutes < 60
      ? `${recipe.cookTimeMinutes}min`
      : `${Math.floor(recipe.cookTimeMinutes / 60)}h${String(recipe.cookTimeMinutes % 60).padStart(2, '0')}`,
    createdOn: recipe.createdOn,
    categoryName: recipe.categoryName,
    servings: null,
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
    <article className="original-recipe">
      <div className="recipe-heading">
        <Link href={fromCategory ? categoryHref(fromCategory) : '/'} className="recipe-back"
          aria-label={fromCategory ? 'Retour à la catégorie' : 'Toutes les recettes'}>
          <span className="material-icons-round" aria-hidden="true">arrow_back</span>
        </Link>
        <h1>{recipe.title}</h1>
        {recipe.categorySlug && recipe.categoryName && <Link className="recipe-category" href={categoryHref(recipe.categorySlug)}>
          {recipe.categoryName}
        </Link>}
      </div>
      <div className="recipe-info-row">
        {recipe.createdOn && <span>Ajouté le <strong><time dateTime={recipe.createdOn}>
          {recipe.createdOn.split('-').reverse().join('/')}
        </time></strong></span>}
        <div className="recipe-page-actions">
          <CopyRecipeLink />
          {recipe.canEdit && recipe.privateRecipe && <>
          <Link href={`/modifier/${encodeURIComponent(slug)}`} aria-label="Modifier la recette">
            <span className="material-icons-round" aria-hidden="true">edit</span>
          </Link>
          <DeleteRecipeForm id={recipe.privateRecipe.id} revision={recipe.privateRecipe.revision} title={recipe.title} />
          </>}
        </div>
      </div>
      {recipe.photo && <RecipeImage photo={recipe.photo} />}
      <div className="recipe-details">
        {recipe.privateRecipe
          ? <RecipeIngredients key={recipe.privateRecipe.id} recipe={recipe.privateRecipe}
              groups={recipe.privateRecipe.groups} cookTime={recipe.cookTime} />
          : <section>
              <p>{recipe.servings} · {recipe.cookTime}</p>
              <h2>Ingrédients</h2>
              <IngredientList ingredients={recipe.ingredients} />
            </section>}
        <section>
          <h2>Préparation</h2>
          <ol>
            {recipe.steps.map((step, index) => (
              <li key={step.id}>
                <h3>ÉTAPE {index + 1}</h3>
                <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>{step.content}</ReactMarkdown>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </article>
  );
}
