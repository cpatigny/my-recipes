'use client';

import { useState } from 'react';
import { RecipePanel } from './recipe-panel';
import { formatIngredient, servingCount, servingRatio, type ShoppingRecipe } from '../catalog/shopping';
import { patchShoppingList, useShoppingItems } from './shopping-store';

type Props = {
  recipe: Pick<ShoppingRecipe, 'id' | 'servings' | 'servingsUnit' | 'ingredients'>;
  groups: { id: string; name: string }[];
  cookTime: string | null;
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

export function RecipeIngredients({ recipe, groups, cookTime }: Props) {
  const base = servingCount(recipe.servings);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState<Set<string>>(() => new Set());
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
        <ul className="recipe-checklist">{ingredients.map(ingredient => (
          <li key={ingredient.id}><label>
            <input type="checkbox" checked={checked.has(ingredient.id)} onChange={event => {
              const isChecked = event.currentTarget.checked;
              setChecked(previous => {
                const next = new Set(previous);
                if (isChecked) next.add(ingredient.id);
                else next.delete(ingredient.id);
                return next;
              });
            }} />
            {formatIngredient(ingredient, Number(ingredient.quantity) * ratio)}
          </label></li>
        ))}</ul>
      </div>
    );
  });
  return (
    <section>
      <button type="button" className="recipe-list-toggle" aria-pressed={inShoppingList} onClick={() => patchShoppingList(items =>
        inShoppingList ? items.filter(item => item.id !== recipe.id) : [...items, { id: recipe.id, servingsNb: servings }],
      )}><span className="material-icons-round" aria-hidden="true">{inShoppingList ? 'remove' : 'add'}</span>
        {inShoppingList ? 'Retirer de la liste de courses' : 'Ajouter à la liste de courses'}</button>
      {cookTime && <p className="recipe-cook-time">Temps de cuisson <strong>{cookTime}</strong></p>}
      <h2>Ingrédients</h2>
      {base
        ? <ServingsControl value={servings} unit={recipe.servingsUnit} setValue={changeServings} />
        : <p>{recipe.servings} {recipe.servingsUnit}</p>}
      {ingredientLists}
      <RecipePanel title="Liste des ingrédients" trigger={<span className="material-icons-round" aria-hidden="true">format_list_bulleted</span>}>
        {ingredientLists}
      </RecipePanel>
    </section>
  );
}
