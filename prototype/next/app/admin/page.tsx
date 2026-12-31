import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdmin } from '../../server/admin-auth';
import { usesNeonCatalog } from '../../server/catalog-mode';
import { SignOutForm } from './sign-out-form';

export const metadata: Metadata = { title: 'Administration' };

export default async function AdminPage() {
  const user = await requireAdmin();

  return (
    <>
      <h1>Administration</h1>
      <p>Connecté avec {user.email}</p>
      <Link href="/" className="back-link">Ouvrir le carnet</Link>
      {usesNeonCatalog() && <p><Link href="/ajouter" className="recipe-link">Ajouter une recette</Link></p>}
      <SignOutForm />
    </>
  );
}
