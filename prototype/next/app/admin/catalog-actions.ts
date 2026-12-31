'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { notFound } from 'next/navigation';
import { catalogFields, entryIdSchema, kindSchema, readCatalogFields, type CatalogKind } from '../../catalog/admin-catalog';
import { requireAdmin } from '../../server/catalog-auth';
import { createNeonCatalogAdminRepository } from '../../server/catalog-admin-repository';
import { usesNeonCatalog } from '../../server/catalog-mode';

type Result = { message: string; success: boolean };

function refreshCatalog(kind: CatalogKind) {
  revalidatePath(catalogFields[kind].path);
  if (kind === 'units') revalidatePath('/unites');
  revalidatePath('/');
  revalidatePath('/categorie/[slug]', 'page');
  revalidatePath('/recette/[slug]', 'page');
}

export async function saveCatalogEntry(kind: CatalogKind, id: string | null, _previous: Result | null, data: FormData) {
  if (!usesNeonCatalog()) notFound();
  await requireAdmin();
  if (!kindSchema.safeParse(kind).success || (id !== null && !entryIdSchema.safeParse(id).success)) notFound();
  const fields = readCatalogFields(kind, data);
  if (!fields) return { success: false, message: 'Vérifie les champs du formulaire.' };

  try {
    const saved = await createNeonCatalogAdminRepository().save(kind, { id: id ?? randomUUID(), ...fields }, id === null);
    if (!saved) return { success: false, message: 'Cet élément a déjà été supprimé.' };
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? error.code : null;
    if (code === '23505') return { success: false, message: 'Ce lien de catégorie est déjà utilisé.' };
    console.error('Unable to save the catalogue entry', { code });
    return { success: false, message: 'Enregistrement indisponible.' };
  }

  refreshCatalog(kind);
  return { success: true, message: 'Enregistré.' };
}

export async function removeCatalogEntry(kind: CatalogKind, id: string) {
  if (!usesNeonCatalog()) notFound();
  await requireAdmin();
  if (!kindSchema.safeParse(kind).success || !entryIdSchema.safeParse(id).success) notFound();

  try {
    await createNeonCatalogAdminRepository().remove(kind, id);
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? error.code : null;
    if (code === '23503') {
      return { success: false, message: 'Cet élément est utilisé dans une recette. Modifie la recette avant de le supprimer.' };
    }
    console.error('Unable to remove the catalogue entry', { code });
    return { success: false, message: 'Suppression indisponible.' };
  }

  refreshCatalog(kind);
  return { success: true, message: 'Supprimé.' };
}
