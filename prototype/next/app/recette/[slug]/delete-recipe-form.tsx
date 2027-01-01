'use client';

import { useActionState, useState } from 'react';
import { removeRecipe } from './delete-actions';

export function DeleteRecipeForm({ id, revision, title }: { id: string; revision: number; title: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, action, pending] = useActionState<string | null>(removeRecipe.bind(null, { id, revision }), null);
  return confirming
    ? <form className="remove-form" action={action}>
        <p>Supprimer définitivement « {title} » ?</p>
        {error && <p role="alert">{error}</p>}
        <div className="editor-actions">
          <button type="submit" disabled={pending}>Confirmer la suppression</button>
          <button type="button" disabled={pending} onClick={() => setConfirming(false)}>Annuler</button>
        </div>
      </form>
    : <button type="button" className="recipe-delete" aria-label="Supprimer la recette" onClick={() => setConfirming(true)}>
        <span className="material-icons-round" aria-hidden="true">delete</span>
      </button>;
}
