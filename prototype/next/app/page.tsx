import Image from 'next/image';
import Link from 'next/link';
import { recipes } from './recipes';

export default function HomePage() {
  return (
    <>
      <h1>Le carnet de recettes</h1>
      <ul className="recipe-list">
        {recipes.map(recipe => (
          <li key={recipe.slug}>
            <article className="recipe-card">
              <Image
                src={recipe.image}
                alt={recipe.imageAlt}
                width={960}
                height={720}
                sizes="(max-width: 720px) 100vw, 520px"
                className="card-image"
                preload
              />
              <div className="card-body">
                <p className="recipe-meta">
                  {recipe.minutes} min <span aria-hidden="true">·</span>{' '}
                  {recipe.servings} personnes
                </p>
                <h2>{recipe.title}</h2>
                <p className="description">{recipe.description}</p>
                <Link
                  className="recipe-link"
                  href={`/recette/${recipe.slug}`}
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
