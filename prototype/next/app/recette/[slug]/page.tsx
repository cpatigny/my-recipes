import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { categoryHref } from '../../../catalog/browse';
import { requireCatalogUser } from '../../../server/catalog-auth';
import { usesNeonCatalog } from '../../../server/catalog-mode';
import { createNeonRecipeRepository } from '../../../server/recipe-repository';
import { css, cx } from '../../../styled-system/css';
import { flex, hstack, vstack } from '../../../styled-system/patterns';
import { RecipeIngredients } from '../../recipe-ingredients';
import { catalogPhoto, formatCookTime, RecipeImage } from '../../recipe-presentation';
import { RecipeSteps } from '../../recipe-steps';
import { recipes } from '../../recipes';
import { button } from '../../ui/button-recipe';
import { Container } from '../../ui/container';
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
      cookTime: formatCookTime(recipe.minutes),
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
    cookTime: recipe.cookTimeMinutes === null ? null : formatCookTime(recipe.cookTimeMinutes),
    createdOn: recipe.createdOn,
    categoryName: recipe.categoryName,
    servings: null,
    photo: recipe.photoKey ? { ...catalogPhoto(recipe.slug, recipe.revision), alt: recipe.title } : null,
    ingredients: [],
    steps: recipe.steps,
  };
}

function IngredientList({ ingredients }: { ingredients: { id: string; text: string }[] }) {
  if (ingredients.length === 0) return null;
  return (
    <ul className={css({ py: '1rem', pl: '1.4rem', listStyleType: 'disc' })}>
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
    <Container as="article" className={cx('panda-ui original-recipe', css({ fontFamily: 'default' }))}>
      <div className={css({ pos: 'relative', m: { base: '1rem 0 1.5625rem', md: '1.25rem 0 2.19rem' } })}>
        <Link href={fromCategory ? categoryHref(fromCategory) : '/'}
          className={flex({ justify: 'center', align: 'center', pos: 'absolute', top: { base: '0', sm: '0.3rem', md: '0.45rem' }, left: '0' })}
          aria-label={fromCategory ? 'Retour à la catégorie' : 'Toutes les recettes'}>
          <span className={cx('material-icons-round', css({ color: 'text', fontSize: { base: '2.2rem!', xsm: '2.6rem!' } }))}
            aria-hidden="true">west</span>
        </Link>
        <div className={vstack({ gap: '0.625rem' })}>
          <h1 className={css({
            fontSize: 'clamp(1.6rem, 0.4429rem + 4.1143vw, 2.5rem)',
            fontWeight: '700',
            textAlign: 'center',
            p: { base: '0 3rem', xsm: '0 3.5rem', md: '0 4rem' },
          })}>{recipe.title}</h1>
          {recipe.categorySlug && recipe.categoryName && (
            <Link href={categoryHref(recipe.categorySlug)} className={cx(
              button({ color: 'primary', visual: 'outline' }),
              css({ p: '0.2rem 1.25rem', fontSize: '1rem' }),
            )}>{recipe.categoryName}</Link>
          )}
        </div>
      </div>
      <div className={flex({ justify: 'space-between', align: 'flex-end', mb: '0.625rem' })}>
        <div>
          {recipe.createdOn && <span>Ajouté le <b><time dateTime={recipe.createdOn}>
            {recipe.createdOn.split('-').reverse().join('/')}
          </time></b></span>}
        </div>
        <div className={hstack({ pos: 'relative', flexWrap: 'wrap' })}>
          <CopyRecipeLink />
          {recipe.canEdit && recipe.privateRecipe && <>
            <Link href={`/modifier/${encodeURIComponent(slug)}`} aria-label="Modifier la recette"
              className={button({ visual: 'semiTransparent', size: 'lg', circle: true, color: 'edit' })}>
              <span className="material-icons-round" aria-hidden="true">edit</span>
            </Link>
            <DeleteRecipeForm id={recipe.privateRecipe.id} revision={recipe.privateRecipe.revision} title={recipe.title} />
          </>}
        </div>
      </div>
      {recipe.photo && <RecipeImage photo={recipe.photo} />}
      {recipe.privateRecipe
        ? <RecipeIngredients key={recipe.privateRecipe.id} recipe={recipe.privateRecipe}
            groups={recipe.privateRecipe.groups} cookTime={recipe.cookTime} />
        : <section className={css({ mt: '2.2rem' })}>
            <p>{recipe.servings} · {recipe.cookTime}</p>
            <h2 className={css({ fontSize: 'clamp(2rem, 1.6295rem + 1.8526vw, 2.44rem)', fontWeight: '600' })}>Ingrédients</h2>
            <IngredientList ingredients={recipe.ingredients} />
          </section>}
      <section aria-labelledby="preparation-heading" className={css({ pb: '3rem' })}>
        <h2 id="preparation-heading" className={css({ fontSize: 'clamp(2rem, 1.6295rem + 1.8526vw, 2.44rem)', fontWeight: '600' })}>
          Préparation
        </h2>
        <RecipeSteps steps={recipe.steps} />
      </section>
    </Container>
  );
}
