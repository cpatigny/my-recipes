'use client';

import { useActionState } from 'react';
import { signOut } from '../connexion/actions';

export function SignOutForm({ className = 'recipe-link', label = 'Se déconnecter' }: {
  className?: string;
  label?: string;
} = {}) {
  const [error, action, pending] = useActionState<string | null>(signOut, null);
  return (
    <form action={action}>
      {error && <p role="alert">{error}</p>}
      <button className={className} type="submit" disabled={pending}>
        {pending ? 'Déconnexion…' : label}
      </button>
    </form>
  );
}
