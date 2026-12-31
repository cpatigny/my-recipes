import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { recipes } from '../../recipes';

type Props = PageProps<'/recette/[slug]'>;
export const dynamicParams = false;

export function generateStaticParams() {
  return recipes.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const recipe = recipes.find(recipe => recipe.slug === slug);
  return recipe ? { title: recipe.title, description: recipe.description } : {};
}

export default async function RecipePage({ params }: Props) {
  const { slug } = await params;
  const recipe = recipes.find(recipe => recipe.slug === slug);
  if (!recipe) notFound();

  return (
    <article>
      <Link href="/" className="back-link">
        <span aria-hidden="true">←</span> Toutes les recettes
      </Link>
      <h1 className="recipe-title">{recipe.title}</h1>
      <p className="recipe-meta">
        {recipe.minutes} min <span aria-hidden="true">·</span>{' '}
        {recipe.servings} personnes
      </p>
      <Image
        src={recipe.image}
        alt={recipe.imageAlt}
        width={960}
        height={720}
        sizes="(max-width: 960px) 100vw, 920px"
        className="detail-image"
        preload
      />
      <div className="recipe-details">
        <section>
          <h2>Ingrédients</h2>
          <ul>
            {recipe.ingredients.map(ingredient => (
              <li key={ingredient}>{ingredient}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Préparation</h2>
          <ol>
            {recipe.steps.map(step => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      </div>
    </article>
  );
}
