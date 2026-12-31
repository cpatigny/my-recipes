import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAdminAuth } from '../../server/admin-auth';
import { SignInForm } from './sign-in-form';

export const metadata: Metadata = { title: 'Connexion' };

export default async function SignInPage() {
  await connection();
  return (
    <>
      <h1>Connexion</h1>
      {getAdminAuth() ? <SignInForm /> : <p>La connexion est indisponible.</p>}
    </>
  );
}
