'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { consolidateShoppingList, servingCount, type ShoppingRecipe } from '../../catalog/shopping';
import { ServingsControl } from '../recipe-ingredients';
import { catalogPhoto, recipeHref } from '../recipe-presentation';
import { patchShoppingList, useShoppingItems } from '../shopping-store';
import { loadShoppingRecipes } from './actions';

export function ShoppingList() {
  const items = useShoppingItems();
  const key = JSON.stringify(items.map(item => item.id));
  const [result, setResult] = useState<{ key: string; recipes: ShoppingRecipe[] | null } | null>(null);
  const [showIngredients, setShowIngredients] = useState(false);
  const [checked, setChecked] = useState<Set<string>>(() => new Set());
  const [copyStatus, setCopyStatus] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (key === '[]') return;
    let active = true;
    loadShoppingRecipes(JSON.parse(key)).then(
      recipes => { if (active) setResult({ key, recipes }); },
      () => { if (active) setResult({ key, recipes: null }); },
    );
    return () => { active = false; };
  }, [key, reload]);

  if (items.length === 0) return <p>Ta liste de courses est vide.</p>;
  if (result?.key !== key) return <p role="status">Chargement des recettes…</p>;
  if (!result.recipes) return (
    <div>
      <p role="alert">La liste de courses est indisponible.</p>
      <button type="button" onClick={() => { setResult(null); setReload(value => value + 1); }}>Réessayer</button>
    </div>
  );
  const recipes = result.recipes;
  const recipesById = new Map(recipes.map(recipe => [recipe.id, recipe]));
  const ingredients = consolidateShoppingList(items, recipes);

  return (
    <>
      <div className="shopping-tabs" role="group" aria-label="Affichage de la liste de courses">
        <button type="button" aria-pressed={!showIngredients} onClick={() => setShowIngredients(false)}>Recettes</button>
        <button type="button" aria-pressed={showIngredients} onClick={() => setShowIngredients(true)}>Ingrédients</button>
      </div>
      {showIngredients ? <>
        <ul className="recipe-checklist">{ingredients.map(item => <li key={item.key}><label>
          <input type="checkbox" checked={checked.has(item.key)} onChange={event => {
            const isChecked = event.currentTarget.checked;
            setChecked(previous => {
              const next = new Set(previous);
              if (isChecked) next.add(item.key);
              else next.delete(item.key);
              return next;
            });
          }} />{item.text}
        </label></li>)}</ul>
        <button className="shopping-copy" type="button" disabled={!ingredients.length} onClick={async () => {
          try {
            await navigator.clipboard.writeText(ingredients.map(item => item.text).join('\n'));
            setCopyStatus('Liste copiée.');
          } catch {
            setCopyStatus('Impossible de copier la liste.');
          }
        }}>Copier les ingrédients</button>
        <p role="status">{copyStatus}</p>
      </> : <ul className="shopping-recipes">
        {items.map(item => {
          const recipe = recipesById.get(item.id);
          const title = recipe?.title ?? 'Recette indisponible';
          const count = recipe && servingCount(recipe.servings);
          return (
            <li key={item.id}>
              {recipe && recipe.photoRevision != null
                ? <Image className="shopping-thumbnail" src={catalogPhoto(recipe.slug, recipe.photoRevision).src}
                    width={80} height={80} alt="" unoptimized />
                : <span aria-hidden="true" className="shopping-thumbnail material-icons-round">image</span>}
              <div className="shopping-card-info">
              {recipe ? <Link href={recipeHref(recipe.slug)}>{title}</Link> : <span>{title}</span>}
              {count ? <ServingsControl value={item.servingsNb || count} unit={recipe?.servingsUnit ?? ''}
                setValue={value => patchShoppingList(current => current.map(row =>
                  row.id === item.id ? { ...row, servingsNb: value } : row,
                ))}
              /> : recipe && <p>{recipe.servings} {recipe.servingsUnit}</p>}
              </div>
              <button className="shopping-remove" type="button" aria-label={`Retirer ${title} de la liste de courses`}
                onClick={() => patchShoppingList(current => current.filter(row => row.id !== item.id))}
              ><span className="material-icons-round" aria-hidden="true">delete_outline</span></button>
            </li>
          );
        })}
      </ul>}
      <button className="shopping-clear" type="button" onClick={() => {
        if (window.confirm('Vider la liste de courses ?')) {
          patchShoppingList(() => []);
          setChecked(new Set());
        }
      }}>Vider la liste</button>
    </>
  );
}
