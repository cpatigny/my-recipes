import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdmin } from '../../server/catalog-auth';
import { SignOutForm } from '../admin/sign-out-form';

export const metadata: Metadata = { title: 'Mon compte' };

export default async function AccountPage() {
  const user = await requireAdmin();
  return (
    <>
      <h1>Mon compte</h1>
      <p>{user.email}</p>
      <p>Administration du carnet</p>
      <p><Link href="/admin">Administration</Link></p>
      <Link href="/" className="back-link">Ouvrir le carnet</Link>
      <SignOutForm />
    </>
  );
}
