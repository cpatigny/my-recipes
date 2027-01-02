import Image from 'next/image';
import { css, cx } from '../styled-system/css';

export interface RecipePhoto {
  src: string;
  alt: string;
  private?: boolean;
}

export function recipeHref(slug: string) {
  return `/recette/${encodeURIComponent(slug)}`;
}

export function formatCookTime(minutes: number) {
  if (minutes < 60) return `${minutes}min`;
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;
}

export function catalogPhoto(id: string, version: string): RecipePhoto {
  return { src: `/photos/${encodeURIComponent(id)}/${version}`, alt: '', private: true };
}

export function RecipeImage({ photo }: { photo: RecipePhoto }) {
  return (
    <div className={cx('recipe-photo-frame', css({ pos: 'relative', w: '100%', aspectRatio: '1 / 1' }))}><Image
      src={photo.src}
      alt={photo.alt}
      fill
      loading="eager"
      sizes="(max-width: 960px) 100vw, 920px"
      className={css({ rounded: '2xl', objectFit: 'cover', objectPosition: 'center' })}
      unoptimized={photo.private === true}
    /></div>
  );
}
