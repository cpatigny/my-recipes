'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { notFound, redirect } from 'next/navigation';
import { draftSchema, editRecipeSchema } from '../../editor/recipe-draft';
import { requireAdmin } from '../../server/catalog-auth';
import { reportFailure, timed } from '../../server/diagnostics';
import { usesNeonCatalog } from '../../server/catalog-mode';
import { encodeRecipePhoto, uploadRecipePhoto } from '../../server/recipe-photos';
import { createNeonRecipeRepository } from '../../server/recipe-repository';

export async function saveRecipe(
  target: { id: string; revision: number } | null,
  _previous: string | null,
  formData: FormData,
) {
  if (!usesNeonCatalog()) notFound();
  await requireAdmin();

  const raw = formData.get('draft');
  if (typeof raw !== 'string') return 'La recette est incomplète.';

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return 'La recette est invalide.';
  }
  const draft = draftSchema.safeParse(value);
  if (!draft.success) return draft.error.issues[0]?.message ?? 'La recette est invalide.';

  const edit = target === null ? null : editRecipeSchema.safeParse(target);
  if (edit && !edit.success) return 'La recette à modifier est invalide.';
  const repository = createNeonRecipeRepository();
  const id = edit?.data.id ?? randomUUID();
  const revision = edit?.data.revision ?? null;
  const file = formData.get('photo');

  let bytes: Buffer | null = null;
  if (file instanceof File && file.size > 0) {
    try {
      bytes = await encodeRecipePhoto(file);
    } catch {
      return 'La photo doit être un fichier JPEG, PNG, WebP ou AVIF valide de 1 Mo maximum.';
    }
  }

  try {
    const current = revision === null ? null : await repository.editorState(id);
    if (revision !== null && current?.revision !== revision) {
      return 'La recette a changé depuis l’ouverture du formulaire. Recharge-la avant de continuer.';
    }
    let photoKey = draft.data.removePhoto ? null : current?.photo_key ?? null;
    if (bytes) {
      const photo = bytes;
      try {
        photoKey = await timed('photo.write', () => uploadRecipePhoto(id, photo));
      } catch (error) {
        reportFailure('photo.write', error);
        return 'Enregistrement indisponible. Réessaie dans un instant.';
      }
    }

    await repository.save(id, revision, draft.data, photoKey);
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? error.code : null;
    if (code === '23505') return 'Le lien de la recette est déjà utilisé. Choisis un autre lien.';
    if (code === '23503') return 'Un ingrédient, une unité, un groupe ou une catégorie est invalide.';
    if (code === '40001') return 'La recette a changé. Recharge-la avant de continuer.';
    return 'Enregistrement indisponible. Réessaie dans un instant.';
  }

  revalidatePath('/');
  revalidatePath('/recette/[slug]', 'page');
  redirect(`/recette/${encodeURIComponent(draft.data.slug)}`);
}
