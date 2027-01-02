'use client';

import { useState } from 'react';
import { css } from '../../../styled-system/css';
import { Button } from '../../ui/button';

export function CopyRecipeLink() {
  const [status, setStatus] = useState('');
  return <>
    <Button type="button" visual="semiTransparent" size="lg" circle
      className={css({ bg: '#eeeeee', color: 'text!', _hover: { borderColor: 'text' } })}
      aria-label="Copier le lien de la recette" onClick={async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setStatus('Lien copié.');
      } catch {
        setStatus('Le lien n’a pas pu être copié.');
      }
    }}><span className="material-icons-round" aria-hidden="true">link</span></Button>
    <span className={css({ pos: 'absolute', right: '0', bottom: '100%', w: 'max-content', fontSize: '0.85rem' })}
      role="status">{status}</span>
  </>;
}
