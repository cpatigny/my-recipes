'use client';

import { useActionState } from 'react';
import { signOut } from '../connexion/actions';

export function SignOutForm() {
  const [error, action, pending] = useActionState<string | null>(signOut, null);
  return (
    <form action={action}>
      {error && <p role="alert">{error}</p>}
      <button className="recipe-link" type="submit" disabled={pending}>
        {pending ? 'Déconnexion…' : 'Se déconnecter'}
      </button>
    </form>
  );
}
