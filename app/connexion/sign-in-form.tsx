'use client';

import { useActionState } from 'react';
import { css } from '../../styled-system/css';
import { Button } from '../ui/button';
import { signIn } from './actions';

const inputStyles = css({
  p: '0.5rem 0.625rem',
  rounded: 'lg',
  mb: '1.125rem',
  WebkitAppearance: 'none',
  shadow: 'rgba(0, 0, 0, 0.16) 0px 1px 4px',
  w: '100%',
  color: 'text',
});

const labelStyles = css({ display: 'block', fontSize: 'text', m: '0.75rem 0 0.2rem' });

export function SignInForm() {
  const [error, action, pending] = useActionState(signIn, null);
  return (
    <form action={action}>
      <div>
        <label htmlFor="email" className={labelStyles}>Email</label>
        <input id="email" name="email" type="email" className={inputStyles} autoComplete="username" required maxLength={254} />
      </div>
      <div>
        <label htmlFor="password" className={labelStyles}>Mot de passe</label>
        <input id="password" name="password" type="password" className={inputStyles} autoComplete="current-password" required maxLength={128} />
      </div>
      {error && <p role="alert" className={css({ color: 'danger', mb: '0.5rem' })}>{error}</p>}
      <Button fullWidth mt="0.5rem" rounded="lg" type="submit" disabled={pending} data-disabled={pending}>
        {pending ? 'Connexion…' : 'Se connecter'}
      </Button>
    </form>
  );
}
