import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import Link from 'next/link';
import { css, cx } from '../styled-system/css';
import { flex } from '../styled-system/patterns';
import { requireCatalogUser } from '../server/catalog-auth';
import { usesNeonCatalog } from '../server/catalog-mode';
import { createNeonRecipeRepository } from '../server/recipe-repository';
import { CatalogList } from './catalog-list';
import type { RecipeCard } from './catalog-card';
import type { CatalogCategory } from './catalog-controls';
import { catalogPhoto } from './recipe-presentation';
import { recipes } from './recipes';
import { CarnetHeader } from './admin/admin-screen';
import { SignOutForm } from './admin/sign-out-form';
import { Container } from './ui/container';
import './catalog-appearance.css';

export async function Catalog({ categorySlug = null }: { categorySlug?: string | null }) {
  await connection();
  const isPrivate = usesNeonCatalog();
  let role: 'admin' | 'reader' | 'demo' = 'demo';
  let cards: RecipeCard[];
  let categories: CatalogCategory[] = [];

  if (isPrivate) {
    const user = await requireCatalogUser();
    role = user.role;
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

  return (
    <div className="catalog-screen">
      {role !== 'demo' && <>
        <CarnetHeader current={categorySlug === null ? '/' : undefined} role={role} />
        <div aria-hidden="true" className={css({ mb: '5.3125rem' })} />
      </>}
      <Container className={cx('panda-ui', css({ fontFamily: 'default' }))}>
        <CatalogList key={categorySlug ?? 'home'} cards={cards} categories={categories}
          activeCategory={categorySlug} categoryName={category?.name} canEdit={role === 'admin'} isPrivate={isPrivate} />
        <footer className={flex({
          align: 'center', justify: 'space-between', bg: 'orange.450',
          p: { base: '1rem 2rem', xsm: '1.4rem 2.4rem', md: '1.95rem 3.25rem' },
          rounded: '2xl', m: { base: '1.5rem 0 0.625rem', xsm: '1.5rem 0 2rem', sm: '3.125rem 0 2rem' },
          fontSize: 'text', color: 'black',
        })}>
          <p className={css({ color: 'white' })}>Made by Clément</p>
          {isPrivate
            ? <SignOutForm label="Déconnexion" className={css({ color: 'white', p: '0.0625rem 0.375rem', cursor: 'pointer' })} />
            : <Link href="/admin" className={css({ color: 'white' })}>Admin</Link>}
        </footer>
      </Container>
    </div>
  );
}
