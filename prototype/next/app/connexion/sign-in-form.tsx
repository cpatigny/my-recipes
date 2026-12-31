'use client';

import { useActionState } from 'react';
import { signIn } from './actions';

export function SignInForm() {
  const [error, action, pending] = useActionState(signIn, null);
  return (
    <form className="sign-in-form" action={action}>
      <label htmlFor="email">Adresse e-mail</label>
      <input id="email" name="email" type="email" autoComplete="username" required maxLength={254} />
      <label htmlFor="password">Mot de passe</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required maxLength={128} />
      {error && <p role="alert">{error}</p>}
      <button className="recipe-link" type="submit" disabled={pending}>
        {pending ? 'Connexion…' : 'Se connecter'}
      </button>
    </form>
  );
}
