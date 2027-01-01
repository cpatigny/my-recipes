'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { browseRecipes, categoryHref } from '../catalog/browse';
import { useLocalPreference } from './local-preference';
import { recipeHref, type RecipePhoto } from './recipe-presentation';
import { servingCount } from '../catalog/shopping';
import { patchShoppingList, useShoppingItems } from './shopping-store';
import { ShoppingList } from './courses/shopping-list';
import { RecipePanel } from './recipe-panel';
import './catalog-appearance.css';

export interface RecipeCard {
  slug: string;
  id: string | null;
  title: string;
  categorySlug: string | null;
  servings: string;
  photo: RecipePhoto | null;
}

export interface CatalogCategory { slug: string; name: string }

const pageSize = 20;

function shuffleKey(value: string, seed: number) {
  let hash = seed;
  for (const character of value) hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193);
  return hash >>> 0;
}

export function CatalogList({ cards, categories, activeCategory, categoryName, canEdit, isPrivate }: {
  cards: RecipeCard[];
  categories: CatalogCategory[];
  activeCategory: string | null;
  categoryName?: string;
  canEdit: boolean;
  isPrivate: boolean;
}) {
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(pageSize);
  const [seed, setSeed] = useState(() => Date.now());
  const [random, setRandom] = useLocalPreference('random-order');
  const [compact, setCompact] = useLocalPreference('zoom-out');
  const shoppingItems = useShoppingItems();
  const results = browseRecipes(cards, search, activeCategory);
  const ordered = random ? [...results].sort((a, b) => shuffleKey(a.slug, seed) - shuffleKey(b.slug, seed)) : results;
  const isSearching = search.trim().length > 0;
  const categoryCounts = new Map<string, number>();
  for (const card of cards) {
    if (card.categorySlug) categoryCounts.set(card.categorySlug, (categoryCounts.get(card.categorySlug) ?? 0) + 1);
  }
  const visibleCategories = categories.filter(category => categoryCounts.has(category.slug) || category.slug === activeCategory)
    .sort((a, b) => (categoryCounts.get(b.slug) ?? 0) - (categoryCounts.get(a.slug) ?? 0));
  return (
    <div className="original-catalog">
      <div className="catalog-brand-row">
        <h1><Image src="/logo.svg" width={45} height={45} alt="" unoptimized />My recipes</h1>
        <div className="catalog-search">
          <span className="material-icons-round" aria-hidden="true">search</span>
          <input type="search" aria-label="Chercher une recette" placeholder="Chercher une recette"
            autoComplete="off" value={search} onChange={event => {
              setSearch(event.target.value);
              setLimit(pageSize);
            }} />
        </div>
      </div>
      <div className="catalog-count-row">
        <h2 role="status">{isSearching
          ? `${results.length} ${results.length === 1 ? 'résultat' : 'résultats'}`
          : categoryName ? `${categoryName} (${results.length})` : `${results.length} ${results.length === 1 ? 'recette' : 'recettes'}`}</h2>
        {canEdit && <Link href="/ajouter" className="catalog-add" aria-label="Ajouter une recette">+ Ajouter</Link>}
      </div>
      {visibleCategories.length > 0 && <nav aria-label="Catégories de recettes" className="catalog-categories">
        <Link href="/" aria-current={activeCategory === null ? 'page' : undefined}>Tout</Link>
        {visibleCategories.map(category => (
          <Link key={category.slug} href={categoryHref(category.slug)}
            aria-current={activeCategory === category.slug ? 'page' : undefined}
          >{category.name}</Link>
        ))}
      </nav>}
      <div className="catalog-tools">
        <button type="button" aria-label="Ordre aléatoire" aria-pressed={random} onClick={() => {
          setSeed(Date.now());
          setRandom(!random);
        }}><span className="material-icons-round" aria-hidden="true">shuffle</span></button>
        <button type="button" aria-label="Vue compacte" aria-pressed={compact} onClick={() => setCompact(!compact)}>
          <span className="material-icons-round" aria-hidden="true">zoom_out</span>
        </button>
      </div>
      {results.length === 0 && <p>{isSearching ? 'Aucune recette ne correspond à la recherche.' : 'Aucune recette à afficher.'}</p>}
      <ul className={compact ? 'recipe-list recipe-list--compact' : 'recipe-list'}>
        {ordered.slice(0, limit).map(recipe => {
          const id = recipe.id;
          const inList = shoppingItems.some(item => item.id === id);
          const viaCategory = !isSearching && activeCategory
            ? `?categorie=${encodeURIComponent(activeCategory)}`
            : '';
          return (
            <li className="catalog-card" key={recipe.slug}>
              {id && !compact && <button className="catalog-card-shopping" type="button" aria-pressed={inList}
                aria-label={`${inList ? 'Retirer de' : 'Ajouter à'} la liste de courses · ${recipe.title}`}
                onClick={() => patchShoppingList(items => items.some(item => item.id === id)
                  ? items.filter(item => item.id !== id)
                  : [...items, { id, servingsNb: servingCount(recipe.servings) ?? 0 }])}>
                <span className="material-icons-round" aria-hidden="true">{inList ? 'delete_outline' : 'post_add'}</span>
              </button>}
              <Link className="catalog-card-link" href={recipeHref(recipe.slug) + viaCategory}
                aria-label={`Voir la recette ${recipe.title}`}>
                {recipe.photo
                  ? <Image src={recipe.photo.src} alt="" fill sizes="(max-width: 450px) 100vw, 33vw"
                      unoptimized={recipe.photo.private} />
                  : <span className="material-icons-round catalog-card-placeholder" aria-hidden="true">image</span>}
                <span className="catalog-card-title">{recipe.title}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {limit < ordered.length && (
        <button type="button" className="catalog-more" onClick={() => setLimit(count => count + pageSize)}>
          Voir plus de recettes
        </button>
      )}
      {isPrivate && <RecipePanel title="Liste de courses" shopping
        trigger={<Image src="/list-icon.svg" alt="" width={32} height={32} unoptimized />}>
        <ShoppingList />
      </RecipePanel>}
    </div>
  );
}
