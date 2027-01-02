import { useRef, useState } from 'react';
import { ComboBox, Input, ListBox, ListBoxItem, Popover } from 'react-aria-components';
import { css, cx } from '../styled-system/css';
import { flex, wrap } from '../styled-system/patterns';
import { searchText } from '../catalog/browse';
import { ingredientSchema, type EditorOptions, type RecipeDraft } from '../editor/recipe-draft';
import { Block } from './ui/block';
import { Button } from './ui/button';
import { UnderlineInput } from './ui/underline-input';

type Ingredient = RecipeDraft['ingredients'][number];
type Option = { id: string; label: string; text: string };
const emptyIngredient = {
  detailsId: '', groupId: '', unitId: '', quantity: '', preposition: '', additionalInfo: '',
};
const text = css({ fontSize: 'text', color: 'text' });

function CatalogSearch({ label, placeholder, options, value, select, className }: {
  label: string; placeholder: string; options: Option[]; value: string;
  select: (id: string) => void; className: string;
}) {
  const [query, setQuery] = useState(() => options.find(option => option.id === value)?.text ?? '');
  const optionsShown = options.filter(option => searchText(option.label).includes(searchText(query)));
  return (
    <ComboBox aria-label={label} items={optionsShown} selectedKey={value || null} inputValue={query}
      className={className}
      onSelectionChange={key => {
        const selected = options.find(option => option.id === key);
        setQuery(selected?.text ?? '');
        select(selected?.id ?? '');
      }}
      onInputChange={search => {
        if (search === '') select('');
        setQuery(search);
      }}>
      <div className={css({ pos: 'relative' })}>
        <Input placeholder={placeholder} className={css({
          w: '100%', py: '0.375rem', borderBottom: '1px solid #dadce0',
          color: 'text', transitionDuration: 'var(--interaction-duration)',
          _placeholder: { color: '#6D6D6D' }, _focus: { borderColor: 'primary' },
        })} />
      </div>
      <Popover className={css({ zIndex: '999999999!' })}>
        <ListBox<Option> className={css({
          w: 'var(--trigger-width)', mt: '0.3rem', rounded: 'lg', bg: 'white',
          shadow: 'rgba(0, 0, 0, 0.16) 0px 1px 4px', overflowY: 'auto', maxH: '6rem',
        })}>
          {option => (
            <ListBoxItem id={option.id} textValue={option.text} className={css({
              p: '0.3rem 0.8rem', w: '100%', fontSize: '1.1rem', cursor: 'pointer',
              display: 'flex', alignItems: 'center', pos: 'relative',
              '&[data-focused]': { bg: 'orange.450', color: 'white' },
              '&[data-selected]': { fontWeight: '600' },
              '&[data-focused][data-selected] .icon': { color: 'white' },
            })}>
              <span aria-hidden="true" className={cx('material-icons-round icon', css({
                display: 'none!', pos: 'absolute', color: 'orange.450', fontSize: '1.2rem!',
                '[data-selected] &': { display: 'block!' },
              }))}>check</span>
              <span className={value ? css({ pl: '1.5rem' }) : undefined}>{option.label}</span>
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </ComboBox>
  );
}

export function IngredientFields({ initial, options, save, close }: {
  initial?: Ingredient; options: EditorOptions; save: (ingredient: Ingredient) => void; close?: () => void;
}) {
  const [item, setItem] = useState(initial ?? emptyIngredient);
  const [entry, setEntry] = useState(0);
  const [error, setError] = useState('');
  const quantity = useRef<HTMLInputElement>(null);
  const units = options.units.map(unit => ({
    id: unit.id, text: unit.singular, label: unit.symbol ? `${unit.singular} (${unit.symbol})` : unit.singular,
  }));
  const ingredients = options.ingredients.map(ingredient => ({
    id: ingredient.id, text: ingredient.name, label: ingredient.name,
  }));

  function submit() {
    if (!item.detailsId) {
      setError('Veuillez sélectionner le nom de l’ingrédient.');
      return;
    }
    const result = ingredientSchema.safeParse({ ...item, id: initial?.id ?? crypto.randomUUID() });
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'L’ingrédient est invalide.');
      return;
    }
    save(result.data);
    if (close) {
      close();
      return;
    }
    quantity.current?.focus();
    setItem(emptyIngredient);
    setEntry(count => count + 1);
    setError('');
  }

  return (
    <>
        <div className={wrap({ gap: '1rem', alignItems: 'flex-end' })}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.target instanceof HTMLInputElement
              && event.target.getAttribute('role') !== 'combobox') {
              event.preventDefault();
              submit();
            }
          }}>
          <UnderlineInput ref={quantity} label="Quantité" inputMode="decimal" value={item.quantity}
            className={css({ flex: 1, minW: '7.5rem' })}
            onChange={event => setItem({ ...item, quantity: event.currentTarget.value })} />
          <CatalogSearch key={`unit-${entry}`} label="Sélectionner une unité" placeholder="Unité" options={units}
            value={item.unitId} select={unitId => setItem(previous => ({ ...previous, unitId }))}
            className={css({ flex: 2, minW: '12.5rem', m: '0.7rem 0 0.2rem' })} />
          <UnderlineInput label="Préposition" value={item.preposition}
            className={css({ flex: '1.5', minW: '8rem' })}
            onChange={event => setItem({ ...item, preposition: event.currentTarget.value })} />
          <CatalogSearch key={`ingredient-${entry}`} label="Sélectionner un ingrédient" placeholder="Ingrédient"
            options={ingredients} value={item.detailsId}
            select={detailsId => setItem(previous => ({ ...previous, detailsId }))}
            className={css({ flex: '100% 1', minW: '12.5rem', m: '0.7rem 0 0.2rem' })} />
          <UnderlineInput label="Information supplémentaire" value={item.additionalInfo}
            className={css({ flex: 1, minW: '12.5rem' })}
            onChange={event => setItem({ ...item, additionalInfo: event.currentTarget.value })} />
        </div>
        {error && <ul className={css({ my: '1rem' })}>
          <li role="alert" className={css({ color: 'danger', listStylePosition: 'inside', listStyleType: 'disc' })}>
            {error}
          </li>
        </ul>}
        {initial ? (
          <div className={flex({ align: 'center', gap: '0.5rem', mt: '0.8rem' })}>
            <Button type="button" size="smd" onClick={submit}>Modifier</Button>
            <Button type="button" size="smd" visual="semiTransparent" onClick={close}>Annuler</Button>
          </div>
        ) : <Button type="button" mt="1.6rem" fullWidth onClick={submit}>
          <span aria-hidden="true" className={cx('material-icons-round', css({ mr: '0.3rem' }))}>add</span>
          Ajouter ingrédient
        </Button>}
    </>
  );
}

export function EditorIngredientEntry({ draft, options, patch }: {
  draft: RecipeDraft; options: EditorOptions; patch: (change: Partial<RecipeDraft>) => void;
}) {
  return (
    <div className={cx('panda-ui', css({ fontFamily: 'default', mb: '1.5rem' }))}>
      <Block>
        <p className={cx(text, css({ mb: '0.5rem' }))}><b>Nombre de portions :</b></p>
        <div className={wrap({ gap: '0.6rem 1rem', align: 'center' })}>
          <UnderlineInput label="XX" aria-label="Nombre de portions" value={draft.servings}
            className={css({ maxW: '4.5rem' })} onChange={event => patch({ servings: event.currentTarget.value })} />
          <UnderlineInput label="Personnes, tartes, bols..." aria-label="Unité des portions" value={draft.servingsUnit}
            className={css({ maxW: '100%', w: '16rem' })} onChange={event => patch({ servingsUnit: event.currentTarget.value })} />
        </div>
        <i className={css({ fontSize: '0.85rem', color: '#6b7280', fontStyle: 'italic' })}>
          Exemple : 2 personnes, 1 tarte, 4 bols...
        </i>
      </Block>
      <Block>
        <p className={cx(text, css({ mb: '0.5rem' }))}><b>Ajout d’ingrédients :</b></p>
        <IngredientFields options={options} save={ingredient => patch({ ingredients: [...draft.ingredients, ingredient] })} />
      </Block>
    </div>
  );
}
