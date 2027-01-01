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
      id: recipe.id,
      title: recipe.title,
      categorySlug: recipe.categorySlug,
      servings: recipe.servings,
      photo: recipe.photoKey ? catalogPhoto(recipe.slug, recipe.revision) : null,
    }));
  } else {
    cards = recipes.map(recipe => ({
      slug: recipe.slug,
      id: null,
      title: recipe.title,
      categorySlug: null,
      servings: String(recipe.servings),
      photo: { src: recipe.image, alt: recipe.imageAlt },
    }));
  }

  const category = categories.find(item => item.slug === categorySlug);
  if (categorySlug && !category) notFound();

  return <CatalogList key={categorySlug ?? 'home'} cards={cards} categories={categories}
    activeCategory={categorySlug} categoryName={category?.name} canEdit={canEdit} isPrivate={isPrivate} />;
}
