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

export function RecipeImage({ photo, detail = false }: { photo: RecipePhoto; detail?: boolean }) {
  return (
    <Image
      src={photo.src}
      alt={photo.alt}
      width={960}
      height={720}
      sizes={detail ? '(max-width: 960px) 100vw, 920px' : '(max-width: 720px) 100vw, 520px'}
      className={detail ? 'detail-image' : 'card-image'}
      unoptimized={photo.private === true}
    />
  );
}

export function RecipeMeta({ values }: { values: (string | null)[] }) {
  const text = values.filter(Boolean).join(' · ');
  return text ? <p className="recipe-meta">{text}</p> : null;
}
