import { RecipePicture } from './ui/recipe-picture';
import Link from 'next/link';
import { css, cx } from '../styled-system/css';
import { grid } from '../styled-system/patterns';
import { catalogPhoto, recipeHref, type RecipePhoto } from './recipe-presentation';
import type { CatalogEntry } from '../server/recipe-repository';
import { Button } from './ui/button';

export type RecipeCard = CatalogEntry | {
  slug: string;
  id: null;
  title: string;
  categorySlug: string | null;
  servings: string;
  photo: RecipePhoto | null;
};

// Allow for a 4:3 photo cropped to the card height and the 1.1x hover zoom.
// With few results the auto-fit grid expands each remaining column.
function cardSizes(compact: boolean, count: number) {
  if (count === 1) return '(max-width: 800px) 100vw, 880px';
  if (compact && count === 2) return '(max-width: 800px) 50vw, 440px';
  return compact ? '(max-width: 449px) 50vw, 280px' : '(max-width: 449px) 100vw, 520px';
}

export function CatalogCard({ recipe, compact, count, inList, category, toggle }: {
  recipe: RecipeCard; compact: boolean; count: number; inList: boolean; category: string | null; toggle: () => void;
}) {
  const search = category ? `?categorie=${encodeURIComponent(category)}` : '';
  const photo = recipe.id === null ? recipe.photo
    : recipe.photoVersion === null ? null : catalogPhoto(recipe.id, recipe.photoVersion);
  return (
    <li className={css({ pos: 'relative', minW: 0 })}>
      {recipe.id && !compact && (
        <Button type="button" size="md" circle aria-pressed={inList}
          aria-label={`${inList ? 'Retirer de' : 'Ajouter à'} la liste de courses · ${recipe.title}`}
          className={css({ pos: 'absolute', top: '0.8rem', right: '0.8rem', zIndex: '9' })}
          onClick={toggle}>
          <span className="material-icons-round" aria-hidden="true">{inList ? 'delete_outline' : 'post_add'}</span>
        </Button>
      )}
      <Link prefetch={false} href={recipeHref(recipe.slug) + search} aria-label={`Voir la recette ${recipe.title}`}
        className={cx('group', grid({
          placeItems: 'end center', h: { base: '15.625rem', xsm: '21.875rem' },
          shadow: 'rgba(0,0,0,.1) 0px 10px 15px -3px, rgba(0,0,0,.05) 0px 4px 6px -2px',
          rounded: '2xl', pos: 'relative', bg: '#f5f5f5', color: 'black', overflow: 'hidden', isolation: 'isolate',
          '[data-zoom-out=true] &': { h: { base: '7.5rem', xsm: '10.5rem' } },
        }))}>
        <div className={cx('catalog-card-art', css({
          pos: 'absolute', inset: '0', rounded: '2xl',
          '&::after': {
            content: '""', pos: 'absolute', inset: '0',
            bg: 'linear-gradient(to bottom, rgba(0,0,0,0) 60%, rgba(0,0,0,.7))',
          },
          '@media (hover: hover) and (prefers-reduced-motion: no-preference)': {
            transition: 'transform 400ms',
            '.group:hover &': { transform: 'scale(1.1)' },
          },
        }))}>
          <RecipePicture src={photo?.src} alt="" fill quality={85} sizes={cardSizes(compact, count)}
            placeholderClass={css({ pos: 'absolute', inset: '0' })}
            className={css({ objectFit: 'cover' })} />
        </div>
        <span className={css({
          p: '0 1rem', m: '1rem auto', textAlign: 'center', pos: 'relative', zIndex: '1',
          color: 'white', fontWeight: '600', fontSize: { base: '1.5rem', xsm: '1.95rem' }, overflowWrap: 'anywhere',
          '[data-zoom-out=true] &': { fontSize: { base: '0.9rem', xsm: '1rem' }, m: '0.5rem auto', p: '0 0.5rem' },
        })}>{recipe.title}</span>
      </Link>
    </li>
  );
}
