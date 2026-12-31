'use client';

import Link from 'next/link';
import { useState } from 'react';
import { browseRecipes, categoryHref } from '../catalog/browse';
import { useLocalPreference } from './local-preference';
import { RecipeImage, recipeHref, RecipeMeta, type RecipePhoto } from './recipe-presentation';

export interface RecipeCard {
  slug: string;
  title: string;
  description: string | null;
  categorySlug: string | null;
  meta: (string | null)[];
  photo: RecipePhoto | null;
}

export interface CatalogCategory { slug: string; name: string }

const pageSize = 24;

function shuffleKey(value: string, seed: number) {
  let hash = seed;
  for (const character of value) hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193);
  return hash >>> 0;
}

export function CatalogList({ cards, categories, activeCategory }: {
  cards: RecipeCard[];
  categories: CatalogCategory[];
  activeCategory: string | null;
}) {
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(pageSize);
  const [seed, setSeed] = useState(() => Date.now());
  const [random, setRandom] = useLocalPreference('random-order');
  const [compact, setCompact] = useLocalPreference('zoom-out');
  const results = browseRecipes(cards, search, activeCategory);
  const ordered = random ? [...results].sort((a, b) => shuffleKey(a.slug, seed) - shuffleKey(b.slug, seed)) : results;
  const isSearching = search.trim().length > 0;
  return (
    <>
      <label className="catalog-search">Chercher une recette
        <input type="search" value={search} onChange={event => {
          setSearch(event.target.value);
          setLimit(pageSize);
        }} />
      </label>
      {categories.length > 0 && <nav aria-label="Catégories de recettes" className="catalog-categories">
        <Link href="/" aria-current={activeCategory === null ? 'page' : undefined}>Toutes</Link>
        {categories.map(category => (
          <Link key={category.slug} href={categoryHref(category.slug)}
            aria-current={activeCategory === category.slug ? 'page' : undefined}
          >{category.name}</Link>
        ))}
      </nav>}
      <div className="catalog-tools">
        <p role="status">{results.length} {results.length === 1 ? 'recette' : 'recettes'}</p>
        <button type="button" aria-pressed={random} onClick={() => {
          setSeed(Date.now());
          setRandom(!random);
        }}>Ordre aléatoire</button>
        <button type="button" aria-pressed={compact} onClick={() => setCompact(!compact)}>Vue compacte</button>
      </div>
      {results.length === 0 && <p>{isSearching ? 'Aucune recette ne correspond à la recherche.' : 'Aucune recette à afficher.'}</p>}
      <ul className={compact ? 'recipe-list recipe-list--compact' : 'recipe-list'}>
        {ordered.slice(0, limit).map(recipe => {
          const viaCategory = !isSearching && activeCategory
            ? `?categorie=${encodeURIComponent(activeCategory)}`
            : '';
          return (
            <li key={recipe.slug}>
              <article className={recipe.photo ? 'recipe-card' : 'recipe-card recipe-card--no-photo'}>
                {recipe.photo && <RecipeImage photo={recipe.photo} />}
                <div className="card-body">
                  <RecipeMeta values={recipe.meta} />
                  <h2>{recipe.title}</h2>
                  {recipe.description && <p className="description">{recipe.description}</p>}
                  <Link className="recipe-link" href={recipeHref(recipe.slug) + viaCategory}
                    aria-label={`Voir la recette ${recipe.title}`}>Voir la recette <span aria-hidden="true">→</span></Link>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
      {limit < ordered.length && (
        <button type="button" className="catalog-more" onClick={() => setLimit(count => count + pageSize)}>
          Voir plus de recettes
        </button>
      )}
    </>
  );
}
