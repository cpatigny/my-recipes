'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Tab, TabList, TabPanel, Tabs, type Key } from 'react-aria-components';
import { consolidateShoppingList, servingCount, type ShoppingRecipe } from '../../catalog/shopping';
import { css, cx } from '../../styled-system/css';
import { flex } from '../../styled-system/patterns';
import { ServingsControl } from '../recipe-ingredients';
import { catalogPhoto, recipeHref } from '../recipe-presentation';
import { patchShoppingList, useShoppingItems } from '../shopping-store';
import { Button } from '../ui/button';
import { IngredientCheckbox } from '../ui/ingredient-checkbox';
import { loadShoppingRecipes } from './actions';

const tab = css({
  flexGrow: 1, flexBasis: '50%', p: '0.6rem 1rem', borderBottom: '2px solid #ddd',
  color: 'text', textAlign: 'center', cursor: 'pointer',
  '&[data-selected]': { borderColor: 'primary', color: 'orange.550' },
});
const tabPanel = css({ px: { base: '1rem', xsm: '1.56rem' }, py: '1rem 3.5rem', minH: '0', overflowY: 'auto' });
const thumbnail = css({
  alignSelf: 'center', w: { base: '4rem', xsm: '5rem' }, h: { base: '4rem', xsm: '5rem' },
  flexShrink: 0, rounded: 'xl',
});

const secondaryText = css({ fontSize: 'text', fontWeight: '300', color: 'text.disabled' });
const emptyShoppingList = 'Vous n’avez aucune recette dans votre liste de courses';

export function ShoppingList() {
  const items = useShoppingItems();
  const key = JSON.stringify(items.map(item => item.id));
  const [result, setResult] = useState<{ key: string; recipes: ShoppingRecipe[] | null } | null>(null);
  const [selectedTab, setSelectedTab] = useState<Key>('recettes');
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

  if (items.length > 0 && result?.key !== key) return <p className={tabPanel} role="status">Chargement des recettes…</p>;
  if (items.length > 0 && !result?.recipes) return (
    <div className={tabPanel}>
      <p role="alert">La liste de courses est indisponible.</p>
      <Button type="button" onClick={() => { setResult(null); setReload(value => value + 1); }}>Réessayer</Button>
    </div>
  );
  const recipes = items.length > 0 ? result?.recipes ?? [] : [];
  const recipesById = new Map(recipes.map(recipe => [recipe.id, recipe]));
  const ingredients = consolidateShoppingList(items, recipes);

  return (
    <Tabs aria-label="Affichage de la liste de courses" selectedKey={selectedTab} onSelectionChange={setSelectedTab}
      className={flex({ direction: 'column', h: '100%', bg: 'bg' })}>
      <TabList className={flex({ justify: 'space-between', flexShrink: 0 })}>
        <Tab id="recettes" className={tab}>Recettes</Tab>
        <Tab id="ingredients" className={tab}>Ingrédients</Tab>
      </TabList>
      <TabPanel id="recettes" className={tabPanel}>
        <div className={flex({ gap: '1rem', justify: 'space-between', align: 'center', m: '1rem 0 1.5rem' })}>
          <h3 className={css({ fontSize: '3xl', fontWeight: '600' })}>
            {items.length} {items.length > 1 ? 'recettes' : 'recette'}
          </h3>
          {items.length > 0 && <Button visual="outline" type="button" className={css({ fontSize: '1rem' })}
            onClick={() => {
              if (window.confirm('Vider la liste de courses ?')) {
                patchShoppingList(() => []);
                setChecked(new Set());
              }
            }}>Vider la liste</Button>}
        </div>
        {items.length === 0 && <p className={secondaryText}>{emptyShoppingList}</p>}
        <ul>{items.map(item => {
          const recipe = recipesById.get(item.id);
          const title = recipe?.title ?? 'Recette indisponible';
          const count = recipe && servingCount(recipe.servings);
          return (
            <li key={item.id} className={flex({
              gap: { base: '0.7rem', xsm: '1rem' }, bg: 'white', p: '0.8rem 0.6rem', rounded: 'xl', mb: '1rem', shadow: 'xs',
            })}>
              {recipe && recipe.photoRevision != null
                ? <Image className={cx(thumbnail, css({ objectFit: 'cover' }))}
                    src={catalogPhoto(recipe.slug, recipe.photoRevision).src} width={80} height={80} alt={title} unoptimized />
                : <div aria-hidden="true" className={cx(thumbnail, flex({ justify: 'center', align: 'center', bg: 'bg' }))}>
                    <span className={cx('material-icons-round', css({ color: '#dfdfdf', fontSize: '2rem!' }))}>image</span>
                  </div>}
              <div className={flex({ direction: 'column', gap: '0.8rem', minW: '0' })}>
                {recipe ? <Link href={recipeHref(recipe.slug)} className={css({
                  color: 'text', fontSize: { base: '1rem', xsm: '1.1rem' }, fontWeight: '600',
                  transitionDuration: '200ms', _hover: { color: 'primary' }, overflowWrap: 'anywhere',
                })}>{title}</Link> : <span>{title}</span>}
                {recipe && count ? <ServingsControl compact value={item.servingsNb || count} unit={recipe.servingsUnit}
                  setValue={value => patchShoppingList(current => current.map(row =>
                    row.id === item.id ? { ...row, servingsNb: value } : row,
                  ))}
                /> : recipe && <p className={css({ fontSize: 'text' })}>{recipe.servings} {recipe.servingsUnit}</p>}
              </div>
              <div className={css({ ml: 'auto' })}>
                <Button type="button" circle aria-label={`Retirer ${title} de la liste de courses`}
                  onClick={() => patchShoppingList(current => current.filter(row => row.id !== item.id))}>
                  <span className={cx('material-icons-round', css({ fontSize: '1.3rem!' }))} aria-hidden="true">delete_outline</span>
                </Button>
              </div>
            </li>
          );
        })}</ul>
      </TabPanel>
      <TabPanel id="ingredients" className={tabPanel}>
        <div className={flex({ align: 'center', gap: '0 1rem', my: '1rem' })}>
          <h3 className={css({ fontSize: '3xl', fontWeight: '600' })}>Liste des ingrédients</h3>
          <Button type="button" size="lg" circle disabled={!ingredients.length} data-disabled={!ingredients.length}
            aria-label="Copier les ingrédients" onClick={async () => {
              try {
                await navigator.clipboard.writeText(ingredients.map(item => item.text).join('\n'));
                setCopyStatus('Liste copiée.');
              } catch {
                setCopyStatus('Impossible de copier la liste.');
              }
            }}><span className={cx('material-icons-round', css({ fontSize: '1.2rem!' }))} aria-hidden="true">content_copy</span>
          </Button>
        </div>
        <p role="status">{copyStatus}</p>
        {ingredients.length === 0 && <p className={secondaryText}>
          {items.length === 0 ? emptyShoppingList : 'Aucun ingrédient dans la liste de courses.'}
        </p>}
        <ul className={css({ py: '1rem' })}>{ingredients.map(item => (
          <li key={item.key}>
            <IngredientCheckbox amount={item.amount} description={item.description}
              checked={checked.has(item.key)} onChange={isChecked => {
                setChecked(previous => {
                  const next = new Set(previous);
                  if (isChecked) next.add(item.key);
                  else next.delete(item.key);
                  return next;
                });
              }} />
          </li>
        ))}</ul>
      </TabPanel>
    </Tabs>
  );
}
