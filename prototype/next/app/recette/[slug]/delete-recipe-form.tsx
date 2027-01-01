'use client';

import { useActionState, useState } from 'react';
import { Button } from '../../ui/button';
import { removeRecipe } from './delete-actions';

export function DeleteRecipeForm({ id, revision, title }: { id: string; revision: number; title: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, action, pending] = useActionState<string | null>(removeRecipe.bind(null, { id, revision }), null);
  return confirming
    ? <form className="remove-form" action={action}>
        <p>Supprimer définitivement « {title} » ?</p>
        {error && <p role="alert">{error}</p>}
        <div className="editor-actions">
          <Button type="submit" color="danger" disabled={pending}>Confirmer la suppression</Button>
          <Button type="button" visual="outline" disabled={pending} onClick={() => setConfirming(false)}>Annuler</Button>
        </div>
      </form>
    : <Button type="button" visual="semiTransparent" size="lg" circle color="danger"
        aria-label="Supprimer la recette" onClick={() => setConfirming(true)}>
        <span className="material-icons-round" aria-hidden="true">delete</span>
      </Button>;
}
