import type { Metadata } from 'next';
import Link from 'next/link';
import { requireCatalogUser } from '../../server/catalog-auth';
import { SignOutForm } from '../admin/sign-out-form';

export const metadata: Metadata = { title: 'Mon compte' };

export default async function AccountPage() {
  const user = await requireCatalogUser();
  return (
    <>
      <h1>Mon compte</h1>
      <p>{user.email}</p>
      <p>{user.role === 'admin' ? 'Administration du carnet' : 'Lecture seule'}</p>
      {user.role === 'admin' && <p><Link href="/admin">Administration</Link></p>}
      <Link href="/" className="back-link">Ouvrir le carnet</Link>
      <SignOutForm />
    </>
  );
}
