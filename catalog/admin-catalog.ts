import { z } from 'zod';
import { slugFromTitle } from '../editor/recipe-draft.ts';

export const kindSchema = z.enum(['categories', 'ingredients', 'units']);
export type CatalogKind = z.infer<typeof kindSchema>;
export const entryIdSchema = z.string().min(1).max(200).regex(/^[^\0]+$/);

export interface CatalogEntry {
  id: string;
  label: string;
  secondary: string | null;
  symbol: string | null;
}

export const catalogFields = {
  categories: { path: '/categories', title: 'Catégories', label: 'Nom', secondary: 'Lien de la catégorie' },
  ingredients: { path: '/ingredients', title: 'Ingrédients', label: 'Nom', secondary: 'Pluriel' },
  units: { path: '/unit%C3%A9s', title: 'Unités', label: 'Singulier', secondary: 'Pluriel' },
} satisfies Record<CatalogKind, { path: string; title: string; label: string; secondary: string }>;

const fields = z.object({
  label: z.string().trim().min(1).max(150),
  secondary: z.string().trim().max(150),
  symbol: z.string().trim().max(25),
});

export function readCatalogFields(kind: CatalogKind, data: FormData) {
  const values = fields.safeParse({
    label: data.get('label'),
    secondary: data.get('secondary'),
    symbol: data.get('symbol') ?? '',
  });
  if (!values.success) return null;

  const { label, secondary, symbol } = values.data;
  if (kind === 'categories') {
    const slug = secondary || slugFromTitle(label);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
    return { label, secondary: slug, symbol: null };
  }
  if (kind === 'units' && !secondary) return null;
  return { label, secondary: secondary || null, symbol: kind === 'units' ? symbol || null : null };
}
