'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { formatIngredient, servingCount, servingRatio, type ShoppingRecipe } from '../catalog/shopping';
import { patchShoppingList, useShoppingItems } from './shopping-store';

type Props = {
  recipe: Pick<ShoppingRecipe, 'id' | 'servings' | 'servingsUnit' | 'ingredients'>;
  groups: { id: string; name: string }[];
};

export function ServingsControl({ value, unit, setValue }: {
  value: number;
  unit: string;
  setValue: (value: number) => void;
}) {
  return (
    <div className="servings-control">
      <button type="button" aria-label="Diminuer le nombre de portions" disabled={value <= 1}
        onClick={() => setValue(Math.max(1, value - 1))}>−</button>
      <span>{value} {unit}</span>
      <button type="button" aria-label="Augmenter le nombre de portions"
        onClick={() => setValue(value + 1)}>+</button>
    </div>
  );
}

function IngredientDialog({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const restore = useRef<(() => void) | null>(null);
  useEffect(() => () => restore.current?.(), []);

  function open() {
    if (!dialog.current || dialog.current.open) return;
    const previous = document.body.style.overflow;
    dialog.current.showModal();
    document.body.style.overflow = 'hidden';
    restore.current = () => { document.body.style.overflow = previous; };
  }

  return (
    <>
      <button className="ingredients-dialog-trigger" type="button" onClick={open}>
        Ouvrir la liste des ingrédients
      </button>
      <dialog className="ingredients-dialog" ref={dialog} aria-labelledby="ingredient-dialog-title" onClose={() => {
        restore.current?.();
        restore.current = null;
      }}>
        <h2 id="ingredient-dialog-title">Liste des ingrédients</h2>
        <form method="dialog"><button type="submit">Fermer la liste des ingrédients</button></form>
        {children}
      </dialog>
    </>
  );
}

export function RecipeIngredients({ recipe, groups }: Props) {
  const base = servingCount(recipe.servings);
  const [selected, setSelected] = useState<number | null>(null);
  const shoppingItems = useShoppingItems();
  const shoppingItem = shoppingItems.find(item => item.id === recipe.id);
  const inShoppingList = Boolean(shoppingItem);
  const servings = selected ?? (shoppingItem?.servingsNb || base || 0);
  function changeServings(value: number) {
    setSelected(value);
    if (inShoppingList) {
      patchShoppingList(items => items.map(item => item.id === recipe.id ? { ...item, servingsNb: value } : item));
    }
  }

  const sections = [{ id: null, name: '' }, ...groups];
  const ratio = servingRatio(recipe.servings, servings);
  const ingredientLists = sections.map(section => {
    const ingredients = recipe.ingredients.filter(ingredient => ingredient.groupId === section.id);
    if (ingredients.length === 0) return null;
    return (
      <div key={section.id ?? 'ungrouped'}>
        {section.name && <h3>{section.name}</h3>}
        <ul>{ingredients.map(ingredient => (
          <li key={ingredient.id}>{formatIngredient(ingredient, Number(ingredient.quantity) * ratio)}</li>
        ))}</ul>
      </div>
    );
  });
  return (
    <section>
      <h2>Ingrédients</h2>
      {base
        ? <ServingsControl value={servings} unit={recipe.servingsUnit} setValue={changeServings} />
        : <p>{recipe.servings} {recipe.servingsUnit}</p>}
      <button type="button" className="recipe-link" aria-pressed={inShoppingList} onClick={() => patchShoppingList(items =>
        inShoppingList ? items.filter(item => item.id !== recipe.id) : [...items, { id: recipe.id, servingsNb: servings }],
      )}>{inShoppingList ? 'Retirer de la liste de courses' : 'Ajouter à la liste de courses'}</button>
      <IngredientDialog>{ingredientLists}</IngredientDialog>
      {ingredientLists}
    </section>
  );
}
