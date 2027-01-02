'use server';

import { redirect } from 'next/navigation';
import { getCatalogAuth } from '../../server/catalog-auth';
import { authRequest, reportFailure } from '../../server/diagnostics';

export async function signIn(_previous: string | null, formData: FormData) {
  const service = getCatalogAuth(true);
  if (!service) return 'La connexion est indisponible.';

  const email = formData.get('email');
  const password = formData.get('password');
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password ||
      email.length > 254 || password.length > 128) {
    return 'Renseigne une adresse e-mail et un mot de passe valides.';
  }

  const result = await authRequest('auth.login', () => service.auth.signIn.email({ email: email.trim(), password }));
  if (!result?.data) return 'Connexion impossible avec ces identifiants.';

  if (result.data.user.id !== service.adminId) {
    reportFailure('auth.login', { code: 'NOT_ADMIN' });
    await authRequest('auth.logout', () => service.auth.signOut());
    return 'Connexion impossible avec ces identifiants.';
  }

  redirect('/admin');
}

export async function signOut() {
  const service = getCatalogAuth();
  if (service) {
    const result = await authRequest('auth.logout', () => service.auth.signOut());
    if (!result) return 'La déconnexion a échoué. Réessaie.';
  }
  redirect('/connexion');
}
