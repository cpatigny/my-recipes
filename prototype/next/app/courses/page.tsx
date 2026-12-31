import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { requireCatalogUser } from '../../server/catalog-auth';
import { usesNeonCatalog } from '../../server/catalog-mode';
import { ShoppingList } from './shopping-list';

export const metadata: Metadata = { title: 'Liste de courses' };

export default async function ShoppingPage() {
  await connection();
  if (!usesNeonCatalog()) notFound();
  await requireCatalogUser();
  return <><h1>Liste de courses</h1><ShoppingList /></>;
}
