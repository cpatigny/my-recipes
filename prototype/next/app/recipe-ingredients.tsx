'use client';

import { useState } from 'react';
import { css, cx } from '../styled-system/css';
import { RecipePanel } from './recipe-panel';
import { formatIngredientParts, servingCount, servingRatio, type ShoppingRecipe } from '../catalog/shopping';
import { patchShoppingList, useShoppingItems } from './shopping-store';
import { Button } from './ui/button';
import { IngredientCheckbox } from './ui/ingredient-checkbox';

type Props = {
  recipe: Pick<ShoppingRecipe, 'id' | 'servings' | 'servingsUnit' | 'ingredients'>;
  groups: { id: string; name: string }[];
  cookTime: string | null;
};

export function ServingsControl({ value, unit, setValue, compact = false }: {
  value: number;
  unit: string;
  setValue: (value: number) => void;
  compact?: boolean;
}) {
  const icon = cx('material-icons-round', compact ? css({ fontSize: '1.1rem!' }) : css({ fontSize: '1.4rem!' }));
  return (
    <div className={cx(
      css({ display: 'inline-flex', alignItems: 'center', m: '1.5rem 0 1.2rem' }),
      compact && css({ m: '0!' }),
    )}>
      <Button type="button" aria-label="Diminuer le nombre de portions" circle
        disabled={value <= 1} data-disabled={value <= 1} className={css({ bg: 'orange.400' })}
        onClick={() => setValue(Math.max(1, value - 1))}>
        <span className={icon} aria-hidden="true">remove</span>
      </Button>
      <p className={cx(
        css({ mx: '0.3rem', px: '0.6rem' }),
        compact ? css({ fontSize: { base: '0.9rem', xsm: '1rem' } }) : css({ fontSize: '1.2rem' }),
      )}><b>{value} {unit}</b></p>
      <Button type="button" aria-label="Augmenter le nombre de portions" circle className={css({ bg: 'orange.400' })}
        onClick={() => setValue(value + 1)}>
        <span className={icon} aria-hidden="true">add</span>
      </Button>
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
        {section.name && <p className={css({ mt: '1.6rem' })}>{section.name} :</p>}
        <ul className={css({ py: '1rem' })}>{ingredients.map(ingredient => {
          const { amount, description } = formatIngredientParts(ingredient, Number(ingredient.quantity) * ratio);
          return (
            <li key={ingredient.id}>
              <IngredientCheckbox amount={amount} description={description}
                checked={checked.has(ingredient.id)} onChange={isChecked => {
                  setChecked(previous => {
                    const next = new Set(previous);
                    if (isChecked) next.add(ingredient.id);
                    else next.delete(ingredient.id);
                    return next;
                  });
                }} />
            </li>
          );
        })}</ul>
      </div>
    );
  });
  return (
    <>
      <Button type="button" fullWidth className={css({ px: '1.2rem', mt: '1rem' })}
        aria-pressed={inShoppingList} onClick={() => patchShoppingList(items =>
        inShoppingList ? items.filter(item => item.id !== recipe.id) : [...items, { id: recipe.id, servingsNb: servings }],
      )}><span className={cx('material-icons-round', css({ mr: '0.4rem' }))} aria-hidden="true">{inShoppingList ? 'remove' : 'add'}</span>
        {inShoppingList ? 'Retirer de la liste de courses' : 'Ajouter à la liste de courses'}</Button>
      {cookTime && <p className={css({ mt: '1.5rem' })}>Temps de cuisson : <b>{cookTime}</b></p>}
      <section className={css({ mt: '2.2rem' })}>
        <h2 className={css({ fontSize: 'clamp(2rem, 1.6295rem + 1.8526vw, 2.44rem)', fontWeight: '600' })}>Ingrédients</h2>
        {base
          ? <ServingsControl value={servings} unit={recipe.servingsUnit} setValue={changeServings} />
          : <p className={css({ m: '1.5rem 0 1.2rem', fontSize: '1.2rem', fontWeight: '700' })}>{recipe.servings} {recipe.servingsUnit}</p>}
        {ingredientLists}
      </section>
      <RecipePanel title="Liste des ingrédients" trigger={<span className="material-icons-round" aria-hidden="true">format_list_bulleted</span>}>
        {ingredientLists}
      </RecipePanel>
    </>
  );
}
