'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { consolidateShoppingList, servingCount, type ShoppingRecipe } from '../../catalog/shopping';
import { ServingsControl } from '../recipe-ingredients';
import { recipeHref } from '../recipe-presentation';
import { patchShoppingList, useShoppingItems } from '../shopping-store';
import { loadShoppingRecipes } from './actions';

export function ShoppingList() {
  const items = useShoppingItems();
  const key = JSON.stringify(items.map(item => item.id));
  const [result, setResult] = useState<{ key: string; recipes: ShoppingRecipe[] | null } | null>(null);
  const [showIngredients, setShowIngredients] = useState(false);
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
      <div className="catalog-tools" aria-label="Affichage de la liste de courses">
        <button type="button" aria-pressed={!showIngredients} onClick={() => setShowIngredients(false)}>Recettes</button>
        <button type="button" aria-pressed={showIngredients} onClick={() => setShowIngredients(true)}>Ingrédients</button>
        <button type="button" onClick={() => {
          if (window.confirm('Vider la liste de courses ?')) patchShoppingList(() => []);
        }}>Vider la liste</button>
      </div>
      {showIngredients ? <>
        <ul>{ingredients.map(item => <li key={item.key}>{item.text}</li>)}</ul>
        <button type="button" disabled={!ingredients.length} onClick={async () => {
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
              {recipe ? <Link href={recipeHref(recipe.slug)}>{title}</Link> : <span>{title}</span>}
              {count ? <ServingsControl value={item.servingsNb || count} unit={recipe?.servingsUnit ?? ''}
                setValue={value => patchShoppingList(current => current.map(row =>
                  row.id === item.id ? { ...row, servingsNb: value } : row,
                ))}
              /> : recipe && <p>{recipe.servings} {recipe.servingsUnit}</p>}
              <button type="button" aria-label={`Retirer ${title} de la liste de courses`}
                onClick={() => patchShoppingList(current => current.filter(row => row.id !== item.id))}
              >Retirer</button>
            </li>
          );
        })}
      </ul>}
    </>
  );
}
