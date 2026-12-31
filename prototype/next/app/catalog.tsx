import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { requireCatalogUser } from '../server/catalog-auth';
import { usesNeonCatalog } from '../server/catalog-mode';
import { createNeonRecipeRepository } from '../server/recipe-repository';
import { CatalogList, type RecipeCard, type CatalogCategory } from './catalog-list';
import { catalogPhoto } from './recipe-presentation';
import { recipes } from './recipes';

export async function Catalog({ categorySlug = null }: { categorySlug?: string | null }) {
  await connection();
  const isPrivate = usesNeonCatalog();
  let canEdit = false;
  let cards: RecipeCard[];
  let categories: CatalogCategory[] = [];

  if (isPrivate) {
    const user = await requireCatalogUser();
    canEdit = user.role === 'admin';
    const repository = createNeonRecipeRepository();
    const [recipes, catalogCategories] = await Promise.all([repository.list(), repository.listCategories()]);
    categories = catalogCategories;
    cards = recipes.map(recipe => ({
      slug: recipe.slug,
      title: recipe.title,
      description: null,
      categorySlug: recipe.categorySlug,
      meta: [
        recipe.categoryName,
        recipe.cookTimeMinutes === null ? null : `${recipe.cookTimeMinutes} min`,
        `${recipe.servings} ${recipe.servingsUnit}`.trim(),
      ],
      photo: recipe.photoKey ? catalogPhoto(recipe.slug, recipe.revision) : null,
    }));
  } else {
    cards = recipes.map(recipe => ({
      slug: recipe.slug,
      title: recipe.title,
      description: recipe.description,
      categorySlug: null,
      meta: [`${recipe.minutes} min`, `${recipe.servings} personnes`],
      photo: { src: recipe.image, alt: recipe.imageAlt },
    }));
  }

  const category = categories.find(item => item.slug === categorySlug);
  if (categorySlug && !category) notFound();

  return (
    <>
      <h1>{category?.name ?? 'Le carnet de recettes'}</h1>
      {canEdit && <p><Link href="/ajouter" className="recipe-link">Ajouter une recette</Link></p>}
      <CatalogList key={categorySlug ?? 'home'} cards={cards} categories={categories} activeCategory={categorySlug} />
    </>
  );
}
