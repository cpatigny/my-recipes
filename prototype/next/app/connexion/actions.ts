'use server';

import { redirect } from 'next/navigation';
import { catalogRole } from '../../server/catalog-access';
import { getCatalogAuth } from '../../server/catalog-auth';

export async function signIn(_previous: string | null, formData: FormData) {
  const service = getCatalogAuth();
  if (!service) return 'La connexion est indisponible.';

  const email = formData.get('email');
  const password = formData.get('password');
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password ||
      email.length > 254 || password.length > 128) {
    return 'Renseigne une adresse e-mail et un mot de passe valides.';
  }

  const { data, error } = await service.auth.signIn.email({ email: email.trim(), password });
  if (error || !data) return 'Connexion impossible avec ces identifiants.';

  const role = catalogRole(data.user.id, service.access);
  if (!role) {
    await service.auth.signOut();
    return 'Connexion impossible avec ces identifiants.';
  }

  redirect(role === 'admin' ? '/admin' : '/');
}

export async function signOut() {
  const service = getCatalogAuth();
  if (service) {
    const { error } = await service.auth.signOut();
    if (error) return 'La déconnexion a échoué. Réessaie.';
  }
  redirect('/connexion');
}
