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
    : <button type="button" className="admin-remove" aria-label={`Supprimer ${entry.label}`}
        onClick={() => setConfirming(true)}>
        <span className="material-icons-round" aria-hidden="true">delete_outline</span>
      </button>;
}

export function CatalogManager({ kind, entries }: { kind: CatalogKind; entries: CatalogEntry[] }) {
  const [search, setSearch] = useState('');
  const needle = searchText(search);
  const matches = entries.filter(entry => [entry.label, entry.secondary, entry.symbol]
    .some(field => field && searchText(field).includes(needle)));
  const addTitle = {
    categories: 'Ajouter une catégorie',
    ingredients: 'Ajouter un ingrédient',
    units: 'Ajouter une unité',
  }[kind];
  const listTitle = {
    categories: 'Liste des catégories',
    ingredients: 'Liste des ingrédients',
    units: 'Liste des unités',
  }[kind];
  return (
    <>
      <section className="admin-block" aria-labelledby="admin-add-title">
        <h2 id="admin-add-title">{addTitle}</h2>
        <EntryForm kind={kind} />
      </section>
      <section className="admin-block">
        <h2>{listTitle}</h2>
        <label className="catalog-search">Rechercher
          <input type="search" value={search} onChange={event => setSearch(event.target.value)} />
        </label>
        {matches.length === 0 && <p>Aucun élément à afficher.</p>}
        <ul className="admin-catalog-list">
          {matches.map(entry => (
            <li key={entry.id}>
              <details className="admin-entry">
                <summary>
                  <span>{entry.label}{entry.symbol ? ` (${entry.symbol})` : ''}</span>
                  <span className="material-icons-round" aria-hidden="true">edit</span>
                </summary>
                <EntryForm key={JSON.stringify(entry)} kind={kind} entry={entry} />
              </details>
              <RemoveEntry kind={kind} entry={entry} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
