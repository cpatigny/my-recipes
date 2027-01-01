import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdmin } from '../../server/catalog-auth';
import { usesNeonCatalog } from '../../server/catalog-mode';
import { AdminScreen } from './admin-screen';

export const metadata: Metadata = { title: 'Administration' };

export default async function AdminPage() {
  const user = await requireAdmin();

  return (
    <AdminScreen current="/admin">
      <h1>Administration</h1>
      <section className="admin-block">
        <p>Connecté avec {user.email}</p>
        {usesNeonCatalog() && <Link href="/ajouter" className="recipe-link">Ajouter une recette</Link>}
      </section>
    </AdminScreen>
  );
}
