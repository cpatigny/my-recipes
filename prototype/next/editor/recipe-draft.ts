import { z } from 'zod';

const id = z.string().min(1).max(200).regex(/^[A-Za-z0-9_-]+$/);
const optionalText = z.string().trim().max(250);
const title = z.string().trim().min(1, 'Renseigne le titre.').max(200);
const slug = z.string().min(1).max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Le lien de la recette est invalide.');
const cookTime = z.string().refine(value =>
  value === '' || (/^\d+$/.test(value) && Number(value) <= 14400),
  'Indique un temps de cuisson entier en minutes.',
);

const groupSchema = z.object({ id, name: z.string().trim().min(1, 'Nomme chaque groupe.').max(100) });
const stepSchema = z.object({ id, content: z.string().trim().min(1, 'Complète chaque étape.').max(10000) });
export const ingredientSchema = z.object({
  id,
  detailsId: id,
  groupId: id.or(z.literal('')),
  unitId: id.or(z.literal('')),
  quantity: z.string().max(30).regex(/^(?:[0-9]+(?:[.,][0-9]+)?)?$/, 'La quantité est invalide.'),
  preposition: optionalText,
  additionalInfo: optionalText,
}).refine(row => !row.unitId || row.quantity !== '', 'Indique la quantité pour chaque unité sélectionnée.');

export const informationSchema = z.object({ title, slug, categoryId: id.or(z.literal('')), cookTime });
export const ingredientsSchema = z.object({
  servings: optionalText,
  servingsUnit: optionalText,
  groups: z.array(groupSchema).max(100),
  ingredients: z.array(ingredientSchema).min(1, 'Ajoute au moins un ingrédient.').max(300),
});
export const preparationSchema = z.object({
  steps: z.array(stepSchema).min(1, 'Ajoute au moins une étape.').max(100),
});

export const draftSchema = z.object({
  ...informationSchema.shape,
  ...ingredientsSchema.shape,
  ...preparationSchema.shape,
  removePhoto: z.boolean(),
});

export type RecipeDraft = z.infer<typeof draftSchema>;

export const editRecipeSchema = z.object({ id, revision: z.number().int().nonnegative() });

export interface EditorOptions {
  categories: { id: string; name: string }[];
  ingredients: { id: string; name: string; plural: string | null }[];
  units: { id: string; singular: string; plural: string; symbol: string | null }[];
}

export function slugFromTitle(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
