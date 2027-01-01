import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getCatalogAuth } from '../../server/catalog-auth';
import { SignInForm } from './sign-in-form';

export const metadata: Metadata = { title: 'Connexion' };

export default async function SignInPage() {
  await connection();
  return (
    <section className="sign-in-card">
      <h1>Connexion</h1>
      {getCatalogAuth() ? <SignInForm /> : <p>La connexion est indisponible.</p>}
    </section>
  );
}
