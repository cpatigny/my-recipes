'use client';

import { useState } from 'react';

export function CopyRecipeLink() {
  const [status, setStatus] = useState('');
  return <>
    <button type="button" aria-label="Copier le lien de la recette" onClick={async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setStatus('Lien copié.');
      } catch {
        setStatus('Le lien n’a pas pu être copié.');
      }
    }}><span className="material-icons-round" aria-hidden="true">link</span></button>
    <span className="recipe-copy-status" role="status">{status}</span>
  </>;
}
