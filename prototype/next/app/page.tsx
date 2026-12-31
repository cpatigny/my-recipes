import Link from 'next/link';
import { connection } from 'next/server';
import { requireAdmin } from '../server/admin-auth';
import { usesNeonCatalog } from '../server/catalog-mode';
import { createNeonRecipeRepository } from '../server/recipe-repository';
import { catalogPhoto, RecipeImage, recipeHref, RecipeMeta } from './recipe-presentation';
import { recipes } from './recipes';

async function loadCards() {
  if (!usesNeonCatalog()) {
    return recipes.map(recipe => ({
      slug: recipe.slug,
      title: recipe.title,
      description: recipe.description,
      meta: [`${recipe.minutes} min`, `${recipe.servings} personnes`],
      photo: { src: recipe.image, alt: recipe.imageAlt },
    }));
  }

  await requireAdmin();
  return (await createNeonRecipeRepository().list()).map(recipe => ({
    slug: recipe.slug,
    title: recipe.title,
    description: null,
    meta: [
      recipe.categoryName,
      recipe.cookTimeMinutes === null ? null : `${recipe.cookTimeMinutes} min`,
      `${recipe.servings} ${recipe.servingsUnit}`.trim(),
    ],
    photo: recipe.photoKey ? catalogPhoto(recipe.slug) : null,
  }));
}

export default async function HomePage() {
  await connection();
  const cards = await loadCards();
  return (
    <>
      <h1>Le carnet de recettes</h1>
      {usesNeonCatalog() && <p><Link href="/ajouter" className="recipe-link">Ajouter une recette</Link></p>}
      {cards.length === 0 && <p>Le carnet est vide.</p>}
      <ul className="recipe-list">
        {cards.map(recipe => (
          <li key={recipe.slug}>
            <article className={recipe.photo ? 'recipe-card' : 'recipe-card recipe-card--no-photo'}>
              {recipe.photo && <RecipeImage photo={recipe.photo} />}
              <div className="card-body">
                <RecipeMeta values={recipe.meta} />
                <h2>{recipe.title}</h2>
                {recipe.description && <p className="description">{recipe.description}</p>}
                <Link
                  className="recipe-link"
                  href={recipeHref(recipe.slug)}
                  aria-label={`Voir la recette ${recipe.title}`}
                >
                  Voir la recette <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}
