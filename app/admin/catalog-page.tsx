import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { catalogFields, type CatalogKind } from '../../catalog/admin-catalog';
import { requireAdmin } from '../../server/catalog-auth';
import { createNeonCatalogAdminRepository } from '../../server/catalog-admin-repository';
import { usesNeonCatalog } from '../../server/catalog-mode';
import { CatalogManager } from './catalog-manager';
import { AdminScreen } from './admin-screen';

export async function CatalogAdminPage({ kind }: { kind: CatalogKind }) {
  await connection();
  if (!usesNeonCatalog()) notFound();
  await requireAdmin();
  const entries = await createNeonCatalogAdminRepository().list(kind);

  return (
    <AdminScreen current={catalogFields[kind].path}>
      <h1>{catalogFields[kind].title}</h1>
      <CatalogManager key={kind} kind={kind} entries={entries} />
    </AdminScreen>
  );
}
