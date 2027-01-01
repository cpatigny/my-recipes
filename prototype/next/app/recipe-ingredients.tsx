'use client';

import { useState } from 'react';
import { Checkbox } from 'react-aria-components';
import { css, cx } from '../styled-system/css';
import { flex, square } from '../styled-system/patterns';
import { RecipePanel } from './recipe-panel';
import { formatIngredientParts, servingCount, servingRatio, type ShoppingRecipe } from '../catalog/shopping';
import { patchShoppingList, useShoppingItems } from './shopping-store';
import { Button } from './ui/button';

type Props = {
  recipe: Pick<ShoppingRecipe, 'id' | 'servings' | 'servingsUnit' | 'ingredients'>;
  groups: { id: string; name: string }[];
  cookTime: string | null;
};

export function ServingsControl({ value, unit, setValue, onRecipe = false }: {
  value: number;
  unit: string;
  setValue: (value: number) => void;
  onRecipe?: boolean;
}) {
  if (onRecipe) {
    const icon = cx('material-icons-round', css({ fontSize: '1.4rem!' }));
    return (
      <div className={css({ display: 'inline-flex', alignItems: 'center', m: '1.5rem 0 1.2rem' })}>
        <Button type="button" aria-label="Diminuer le nombre de portions" circle
          disabled={value <= 1} data-disabled={value <= 1} className={css({ bg: 'orange.400' })}
          onClick={() => setValue(Math.max(1, value - 1))}>
          <span className={icon} aria-hidden="true">remove</span>
        </Button>
        <p className={css({ mx: '0.3rem', px: '0.6rem', fontSize: '1.2rem' })}><b>{value} {unit}</b></p>
        <Button type="button" aria-label="Augmenter le nombre de portions" circle className={css({ bg: 'orange.400' })}
          onClick={() => setValue(value + 1)}>
          <span className={icon} aria-hidden="true">add</span>
        </Button>
      </div>
    );
  }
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
        {section.name && <p className={css({ mt: '1.6rem' })}>{section.name} :</p>}
        <ul className={css({ py: '1rem' })}>{ingredients.map(ingredient => {
          const { amount, description } = formatIngredientParts(ingredient, Number(ingredient.quantity) * ratio);
          return (
            <li key={ingredient.id}>
              <Checkbox className={flex({ align: 'center', mb: '1.25rem', fontSize: '1.2rem' })}
                isSelected={checked.has(ingredient.id)} onChange={isChecked => {
                  setChecked(previous => {
                    const next = new Set(previous);
                    if (isChecked) next.add(ingredient.id);
                    else next.delete(ingredient.id);
                    return next;
                  });
                }}>
                {({ isSelected, isFocused }) => (
                  <>
                    <span aria-hidden="true" data-focused={isFocused} data-selected={isSelected} className={square({
                      size: '1.125rem', bg: 'transparent', border: '2px solid rgba(0, 0, 0, 0.65)',
                      rounded: '0.1875rem', pos: 'relative', p: '0',
                      '[data-focused=true]&': { outline: '2px solid #000', outlineOffset: '3px' },
                      '[data-selected=true]&': { borderColor: 'transparent' },
                    })}>
                      {isSelected && <span className={css({
                        pos: 'absolute', top: '-3px', left: '3px', h: '1rem', w: '0.5rem',
                        borderWidth: '0 2px 2px 0', borderColor: 'primary', transform: 'rotate(45deg)',
                      })} />}
                    </span>
                    <span className={css({ flex: '1', cursor: 'pointer', pl: '1.125rem', fontSize: '1.1rem' })}>
                      {amount && <><b>{amount}</b>{' '}</>}{description}
                    </span>
                  </>
                )}
              </Checkbox>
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
          ? <ServingsControl value={servings} unit={recipe.servingsUnit} setValue={changeServings} onRecipe />
          : <p className={css({ m: '1.5rem 0 1.2rem', fontSize: '1.2rem', fontWeight: '700' })}>{recipe.servings} {recipe.servingsUnit}</p>}
        {ingredientLists}
      </section>
      <RecipePanel title="Liste des ingrédients" trigger={<span className="material-icons-round" aria-hidden="true">format_list_bulleted</span>}>
        {ingredientLists}
      </RecipePanel>
    </>
  );
}
