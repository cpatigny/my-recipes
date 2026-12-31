'use client';

import { useActionState, useState } from 'react';
import { catalogFields, type CatalogEntry, type CatalogKind } from '../../catalog/admin-catalog';
import { searchText } from '../../catalog/browse';
import { removeCatalogEntry, saveCatalogEntry } from './catalog-actions';

function EntryForm({ kind, entry }: { kind: CatalogKind; entry?: CatalogEntry }) {
  const fields = catalogFields[kind];
  const [result, save, saving] = useActionState(saveCatalogEntry.bind(null, kind, entry?.id ?? null), null);
  return (
    <form className="recipe-editor" action={save}>
      <label>{fields.label}
        <input name="label" defaultValue={entry?.label} maxLength={150} required />
      </label>
      <label>{fields.secondary}
        <input name="secondary" defaultValue={entry?.secondary ?? ''} maxLength={150} required={kind === 'units'} />
      </label>
      {kind === 'units' && <label>Symbole
        <input name="symbol" defaultValue={entry?.symbol ?? ''} maxLength={25} />
      </label>}
      {result && <p role={result.success ? 'status' : 'alert'}>{result.message}</p>}
      <button className="recipe-link" type="submit" disabled={saving}>{entry ? 'Enregistrer' : 'Ajouter'}</button>
    </form>
  );
}

function RemoveEntry({ kind, entry }: { kind: CatalogKind; entry: CatalogEntry }) {
  const [confirming, setConfirming] = useState(false);
  const [result, remove, pending] = useActionState(removeCatalogEntry.bind(null, kind, entry.id), null);
  return confirming
    ? <form action={remove} className="remove-form">
        <p>{kind === 'categories'
          ? `Supprimer « ${entry.label} » ? Les recettes de cette catégorie seront conservées sans catégorie.`
          : `Supprimer « ${entry.label} » ?`}</p>
        {result && <p role={result.success ? 'status' : 'alert'}>{result.message}</p>}
        <div className="editor-actions">
          <button type="submit" disabled={pending}>Confirmer la suppression</button>
          <button type="button" disabled={pending} onClick={() => setConfirming(false)}>Annuler</button>
        </div>
      </form>
    : <button type="button" className="admin-remove" onClick={() => setConfirming(true)}>Supprimer</button>;
}

export function CatalogManager({ kind, entries }: { kind: CatalogKind; entries: CatalogEntry[] }) {
  const [search, setSearch] = useState('');
  const needle = searchText(search);
  const matches = entries.filter(entry => [entry.label, entry.secondary, entry.symbol]
    .some(field => field && searchText(field).includes(needle)));
  return (
    <>
      <details className="admin-entry">
        <summary>Nouvel élément</summary>
        <EntryForm kind={kind} />
      </details>
      <label className="catalog-search">Rechercher
        <input type="search" value={search} onChange={event => setSearch(event.target.value)} />
      </label>
      {matches.length === 0 && <p>Aucun élément à afficher.</p>}
      {matches.map(entry => (
        <details key={entry.id} className="admin-entry">
          <summary>{entry.label}{entry.symbol ? ` (${entry.symbol})` : ''}</summary>
          <EntryForm key={JSON.stringify(entry)} kind={kind} entry={entry} />
          <RemoveEntry kind={kind} entry={entry} />
        </details>
      ))}
    </>
  );
}
