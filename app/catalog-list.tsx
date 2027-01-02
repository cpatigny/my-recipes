'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { css } from '../styled-system/css';
import { flex, grid, hstack, stack, wrap } from '../styled-system/patterns';
import { browseRecipes } from '../catalog/browse';
import { useLocalPreference } from './local-preference';
import { servingCount } from '../catalog/shopping';
import { patchShoppingList, useShoppingItems } from './shopping-store';
import { ShoppingList } from './courses/shopping-list';
import { RecipePanel } from './recipe-panel';
import { CatalogCard, type RecipeCard } from './catalog-card';
import { CatalogCategories, CatalogOption, CatalogSearch, type CatalogCategory } from './catalog-controls';
import { button } from './ui/button-recipe';
import { Button } from './ui/button';

const pageSize = 20;

function shuffleKey(value: string, seed: number) {
  let hash = seed;
  for (const character of value) hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193);
  return hash >>> 0;
}

export function CatalogList({ cards, categories, activeCategory, categoryName, isAdmin, hasCatalog }: {
  cards: RecipeCard[];
  categories: CatalogCategory[];
  activeCategory: string | null;
  categoryName?: string;
  isAdmin: boolean;
  hasCatalog: boolean;
}) {
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(pageSize);
  const [seed, setSeed] = useState(() => Date.now());
  const [random, setRandom] = useLocalPreference('random-order');
  const [compact, setCompact] = useLocalPreference('zoom-out');
  const shoppingItems = useShoppingItems();
  const results = browseRecipes(cards, search, activeCategory);
  const loadMore = useRef<HTMLButtonElement>(null);
  const hasMore = limit < results.length;
  useEffect(() => {
    const target = loadMore.current;
    if (!target || !hasMore || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setLimit(limit + pageSize);
    }, { rootMargin: '0px 0px 600px' });
    observer.observe(target);
    return () => {
      observer.disconnect();
      observer.takeRecords();
    };
  }, [hasMore, limit, search]);
  const ordered = random ? [...results].sort((a, b) => shuffleKey(a.slug, seed) - shuffleKey(b.slug, seed)) : results;
  const isSearching = search.trim().length > 0;
  const categoryCounts = new Map<string, number>();
  for (const card of cards) {
    if (card.categorySlug) categoryCounts.set(card.categorySlug, (categoryCounts.get(card.categorySlug) ?? 0) + 1);
  }
  const visibleCategories = categories.filter(category => categoryCounts.has(category.slug) || category.slug === activeCategory)
    .sort((a, b) => (categoryCounts.get(b.slug) ?? 0) - (categoryCounts.get(a.slug) ?? 0));
  return (
    <>
      <div className={stack({
        direction: { base: 'column', sm: 'row' }, align: { base: 'flex-start', sm: 'center' },
        gap: '1.35rem 0', justify: 'space-between', mt: '1.5rem',
      })}>
        <h1 data-has-header={isAdmin} className={hstack({
          color: 'primary', fontWeight: '700', fontSize: { base: '1.5rem', xsm: '2rem', md: '2.3rem' }, gap: '0',
          '&[data-has-header=true]': { display: { base: 'none', md: 'flex' } },
        })}>
          <Image src="/logo.svg" width={45} height={45} alt="" unoptimized
            className={css({ mr: '1.5', w: { base: '2.2rem', xsm: '2.8rem' }, h: 'auto' })} />
          My recipes
        </h1>
        <CatalogSearch search={search} withHeader={isAdmin} setSearch={value => {
          setSearch(value);
          setLimit(pageSize);
        }} />
      </div>
      <div className={wrap({
        gap: '0.5rem 1rem', justify: 'space-between', align: 'center',
        m: { base: '1.875rem 0 1.125rem', sm: '4rem 0 0.95rem' },
      })}>
        <h2 role="status" className={css({ fontSize: { base: '2.5rem', md: '3.05rem' }, fontWeight: '600', color: 'text' })}>{isSearching
          ? `${results.length} ${results.length === 1 ? 'résultat' : 'résultats'}`
          : categoryName ? `${categoryName} (${results.length})` : `${results.length} ${results.length === 1 ? 'recette' : 'recettes'}`}</h2>
        {isAdmin && <Link href="/ajouter" className={button({ visual: 'outline', color: 'primary', size: 'sm' })}
          aria-label="Ajouter une recette">+ Ajouter</Link>}
      </div>
      {visibleCategories.length > 0 && <CatalogCategories categories={visibleCategories} active={activeCategory} />}
      <div className={flex({ justify: 'center', m: '1.6rem 0 1rem' })}>
        <div className={flex({
          align: 'center', gap: { base: '0 0.6rem', sm: '0 0.8rem' }, bg: 'white',
          rounded: 'full', p: { base: '0.2rem 0.6rem', sm: '0.4rem 0.8rem' },
        })}>
          <CatalogOption label="Ordre aléatoire" icon="shuffle" active={random} toggle={() => {
            setSeed(Date.now());
            setRandom(!random);
          }} />
          <CatalogOption label="Vue compacte" icon="zoom_out" active={compact} toggle={() => setCompact(!compact)} />
        </div>
      </div>
      {results.length === 0 && (
        <div className={flex({ direction: 'column', align: 'center', mt: '3rem', gap: '1rem' })}>
          <Image src={isSearching ? '/undraw-lost-online.svg' : '/undraw-empty.svg'} alt="" width={260} height={180}
            className={css({ w: '16.25rem', maxW: '100%', h: 'auto' })} unoptimized />
          <p role="status" className={css({ fontSize: 'text', color: 'text' })}>
            {isSearching ? 'Aucun résultat ne correspond à votre recherche' : 'Aucune recette à afficher'}
          </p>
        </div>
      )}
      <ul data-zoom-out={compact} className={grid({
        gridTemplateColumns: {
          base: 'repeat(auto-fit, minmax(min(100%, 12rem), 1fr))',
          xsm: 'repeat(auto-fit, minmax(min(100%, 17.5rem), 1fr))',
        },
        gap: '2.19rem',
        '&[data-zoom-out=true]': {
          gridTemplateColumns: {
            base: 'repeat(auto-fit, minmax(min(100%, 7.5rem), 1fr))',
            xsm: 'repeat(auto-fit, minmax(min(100%, 10.75rem), 1fr))',
          },
          gap: '1rem',
        },
      })}>
        {ordered.slice(0, limit).map(recipe => {
          const id = recipe.id;
          return (
            <CatalogCard key={recipe.slug} recipe={recipe} compact={compact} count={ordered.length}
              inList={shoppingItems.some(item => item.id === id)} category={isSearching ? null : activeCategory}
              toggle={() => {
                if (!id) return;
                patchShoppingList(items => items.some(item => item.id === id)
                  ? items.filter(item => item.id !== id)
                  : [...items, { id, servingsNb: servingCount(recipe.servings) ?? 0 }]);
              }} />
          );
        })}
      </ul>
      {hasMore && (
        <Button ref={loadMore} type="button" visual="outline" mt="1rem" onClick={() => setLimit(limit + pageSize)}>
          Voir plus de recettes
        </Button>
      )}
      {hasCatalog && <RecipePanel title="Liste de courses" shopping
        trigger={<Image src="/list-icon.svg" alt="" width={32} height={32} unoptimized />}>
        <ShoppingList />
      </RecipePanel>}
    </>
  );
}
