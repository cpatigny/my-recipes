import Link from 'next/link';
import { useState } from 'react';
import { css, cx } from '../styled-system/css';
import { flex, wrap } from '../styled-system/patterns';
import { categoryHref } from '../catalog/browse';

export interface CatalogCategory { slug: string; name: string }

const searchIcon = css({
  display: 'flex!', justifyContent: 'center', alignItems: 'center',
  pos: 'absolute', top: '0', bottom: '0', bg: 'transparent', color: '#6b7280',
});

export function CatalogSearch({ search, setSearch, withHeader }: {
  search: string; setSearch: (value: string) => void; withHeader: boolean;
}) {
  return (
    <div data-has-header={withHeader} className={css({
      flexGrow: '1', w: '100%', pos: 'relative',
      maxW: { base: '100%', sm: '40%' }, mt: { base: '0.5rem', sm: '0' },
      '&[data-has-header=true]': { ml: 'auto', maxW: { base: '100%', sm: '50%', md: '40%' } },
    })}>
      <input type="search" aria-label="Chercher une recette" placeholder="Chercher une recette"
        autoComplete="off" value={search} onChange={event => setSearch(event.currentTarget.value)}
        className={css({
          display: 'block', w: '100%',
          p: { base: '0.55rem 1.25rem 0.55rem 3.125rem', sm: '0.7rem 1.25rem 0.7rem 3.125rem' },
          pr: '2.75rem', rounded: 'full', fontSize: 'md', color: 'text', bg: 'white',
          boxShadow: 'rgba(149, 157, 165, 0.1) 0px 8px 24px', border: '1px solid transparent',
          _focus: { borderColor: 'primary' }, _placeholder: { color: '#6b7280' },
          '&::-webkit-search-cancel-button': { appearance: 'none' },
        })} />
      <span className={cx('material-icons-round', searchIcon, css({
        left: '0.94rem', pointerEvents: 'none',
      }))} aria-hidden="true">search</span>
      {search && <button type="button" aria-label="Effacer la recherche" onClick={() => setSearch('')}
        className={cx(searchIcon, css({ right: '0.7rem', py: '0', px: '0.375rem', cursor: 'pointer' }))}>
        <span className="material-icons-round" aria-hidden="true">clear</span>
      </button>}
    </div>
  );
}

const categoryStyle = css({
  bg: 'white', p: { base: '0.375rem 1.25rem', md: '0.425rem 1.5rem' }, color: '#909090',
  transitionDuration: '300ms', rounded: 'full', boxShadow: 'rgba(0, 0, 0, 0.05) 0px 1px 2px 0px',
  whiteSpace: 'nowrap', fontSize: { base: '0.9rem', md: '1rem' }, mb: '2px',
  '&:not([aria-current]):hover': { bg: 'orange.100' },
  '&[aria-current=page]': { bg: 'orange.400', color: 'white' },
});

export function CatalogCategories({ categories, active }: { categories: CatalogCategory[]; active: string | null }) {
  const [atEnd, setAtEnd] = useState(false);
  return (
    <div className={css({ mb: '1rem', pos: 'relative' })}>
      <nav aria-label="Catégories de recettes" onScroll={event => {
        const { scrollLeft, scrollWidth, clientWidth } = event.currentTarget;
        setAtEnd(Math.floor(scrollLeft) + 5 >= scrollWidth - clientWidth);
      }} className={wrap({
        align: 'center', gap: { base: '0.625rem', md: '0.625rem 1rem' },
        '@media (hover: none) and (pointer: coarse)': {
          flexWrap: 'nowrap', overflowX: 'auto', scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
        },
      })}>
        <Link prefetch={false} href="/" className={categoryStyle} aria-current={active === null ? 'page' : undefined}>Tout</Link>
        {categories.map(category => (
          <Link key={category.slug} prefetch={false} href={categoryHref(category.slug)} className={categoryStyle}
            aria-current={active === category.slug ? 'page' : undefined}>{category.name}</Link>
        ))}
      </nav>
      {!atEnd && <span aria-hidden="true" className={css({
        pos: 'absolute', top: 0, bottom: 0, right: 0, w: '1.5625rem', pointerEvents: 'none',
        bg: 'linear-gradient(90deg, rgba(247,247,247,0) 0%, rgba(247,247,247,1) 100%)',
      })} />}
    </div>
  );
}

export function CatalogOption({ label, icon, active, toggle }: {
  label: string; icon: string; active: boolean; toggle: () => void;
}) {
  return (
    <button type="button" aria-label={label} aria-pressed={active} onClick={toggle} className={flex({
      p: '1', transitionDuration: 'var(--interaction-duration)', color: 'text.disabled', cursor: 'pointer',
      '&[aria-pressed=false]:hover': { color: 'text.secondary' },
      '&[aria-pressed=true]': { color: 'orange.400', _hover: { color: 'orange.200' } },
    })}>
      <span className={cx('material-icons-round', css({ fontSize: '1.3rem!' }))} aria-hidden="true">{icon}</span>
    </button>
  );
}
