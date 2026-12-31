import Image from 'next/image';
import type { RecipeDetail } from '../server/recipe-repository';

export interface RecipePhoto {
  src: string;
  alt: string;
  private?: boolean;
}

export function recipeHref(slug: string) {
  return `/recette/${encodeURIComponent(slug)}`;
}

export function catalogPhoto(slug: string): RecipePhoto {
  return { src: `${recipeHref(slug)}/photo`, alt: '', private: true };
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

export function formatIngredient(ingredient: RecipeDetail['ingredients'][number]) {
  const quantity = Number(ingredient.quantity);
  const plural = quantity >= 2;
  const name = plural && ingredient.plural ? ingredient.plural : ingredient.name;
  const unit = ingredient.unitSymbol || (plural ? ingredient.unitPlural : ingredient.unitSingular);
  const preposition = ingredient.preposition?.trim();
  const nameWithPreposition = preposition
    ? `${preposition}${/['’]$/.test(preposition) ? '' : ' '}${name}`
    : name;

  const parts = quantity && ingredient.quantity
    ? [ingredient.quantity.replace('.', ','), unit, nameWithPreposition, ingredient.additionalInfo]
    : [name, ingredient.additionalInfo];
  return parts.filter(Boolean).join(' ');
}
