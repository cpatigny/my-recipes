'use client';

import { useActionState } from 'react';
import { signOut } from '../connexion/actions';

export function SignOutForm({ className = 'recipe-link', label = 'Se déconnecter', formClassName, withIcon }: {
  className?: string;
  label?: string;
  formClassName?: string;
  withIcon?: boolean;
} = {}) {
  const [error, action, pending] = useActionState<string | null>(signOut, null);
  return (
    <form action={action} className={formClassName}>
      {error && <p role="alert">{error}</p>}
      <button className={className} type="submit" disabled={pending}>
        {withIcon && <span className="material-icons-round" aria-hidden="true">logout</span>}
        {pending ? 'Déconnexion…' : label}
      </button>
    </form>
  );
}
