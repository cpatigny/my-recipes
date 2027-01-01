import Image from 'next/image';

export interface RecipePhoto {
  src: string;
  alt: string;
  private?: boolean;
}

export function recipeHref(slug: string) {
  return `/recette/${encodeURIComponent(slug)}`;
}

export function catalogPhoto(slug: string, revision: number): RecipePhoto {
  return { src: `${recipeHref(slug)}/photo?v=${revision}`, alt: '', private: true };
}

export function RecipeImage({ photo }: { photo: RecipePhoto }) {
  return (
    <div className="recipe-photo-frame"><Image
      src={photo.src}
      alt={photo.alt}
      fill
      loading="eager"
      sizes="(max-width: 960px) 100vw, 920px"
      className="detail-image"
      unoptimized={photo.private === true}
    /></div>
  );
}
