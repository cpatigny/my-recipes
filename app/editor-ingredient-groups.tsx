import {
  closestCorners, DndContext, DragOverlay, KeyboardSensor, MouseSensor, pointerWithin, TouchSensor,
  useDndMonitor, useDroppable, useSensor, useSensors,
} from '@dnd-kit/core';
import type { CollisionDetection, DragEndEvent } from '@dnd-kit/core';
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { css, cx } from '../styled-system/css';
import { center, flex } from '../styled-system/patterns';
import { editorIngredientText } from '../editor/ingredient-text';
import type { EditorOptions, RecipeDraft } from '../editor/recipe-draft';
import { IngredientFields } from './editor-ingredient-entry';
import { Block } from './ui/block';
import { Button } from './ui/button';
import { EditorDialog } from './ui/editor-dialog';
import { UnderlineInput } from './ui/underline-input';

type Ingredient = RecipeDraft['ingredients'][number];
type Group = RecipeDraft['groups'][number];
type Editing = { mode: 'create-group' } | { mode: 'edit-group'; group: Group } | { mode: 'ingredient'; item: Ingredient };

const text = css({ fontSize: 'text', color: 'text' });
const secondary = cx(text, css({ fontWeight: '300', color: 'text.disabled' }));
const itemId = (id: string) => `ingredient:${id}`;
const groupId = (id: string) => `group:${id}`;
const containerId = (id: string) => `container:${id}`;

const ingredientCollision: CollisionDetection = args => {
  const groupDrag = String(args.active.id).startsWith('group:');
  const droppableContainers = args.droppableContainers.filter(container =>
    String(container.id).startsWith('group:') === groupDrag);
  const candidates = { ...args, droppableContainers };
  if (!args.pointerCoordinates) return closestCorners(candidates);
  const hits = pointerWithin(candidates);
  const rows = hits.filter(hit => !String(hit.id).startsWith('container:'));
  if (rows.length) return rows;

  // In a different list, its padding and gaps target the next row, or the end.
  const { x, y } = args.pointerCoordinates;
  const destination = hits[0]?.data?.droppableContainer.data.current?.items as string[] | undefined;
  if (destination && !destination.includes(String(args.active.id))) {
    const next = destination.find(id => {
      const rect = args.droppableRects.get(id);
      return rect && y < rect.bottom;
    });
    return next ? [{ id: next }] : hits;
  }

  // Split the space between adjacent rows instead of resetting the whole sort in each gap.
  const ids: string[] = args.active.data.current?.sortable?.items ?? [];
  for (let i = 1; i < ids.length; i++) {
    const above = args.droppableRects.get(ids[i - 1]);
    const below = args.droppableRects.get(ids[i]);
    if (!above || !below || y < above.bottom || y > below.top) continue;
    if (x < Math.max(above.left, below.left) || x > Math.min(above.right, below.right)) continue;
    return [{ id: y - above.bottom < below.top - y ? ids[i - 1] : ids[i] }];
  }
  return hits;
};

type IngredientCardProps = {
  item: Ingredient; options: EditorOptions;
  edit?: () => void; remove?: () => void;
};

function IngredientCard(props: IngredientCardProps) {
  const sortable = useSortable({ id: itemId(props.item.id), data: { ingredient: props.item, options: props.options } });
  const { active, items, index, overIndex } = sortable;
  const shift = active && String(active.id).startsWith('ingredient:') && !items.includes(active.id)
    && overIndex >= 0 && index >= overIndex;
  return (
    <>
      {shift && index === overIndex && <IngredientCardView item={active.data.current?.ingredient}
        options={props.options} placeholder />}
      <IngredientCardView {...props} sortable={sortable} shift={!!shift} />
    </>
  );
}

function IngredientCardView({ item, options, edit, remove, sortable, shift, placeholder }: IngredientCardProps & {
  sortable?: ReturnType<typeof useSortable>;
  shift?: boolean;
  placeholder?: boolean;
}) {
  const { amount, description } = editorIngredientText(item, options);
  const label = [amount, description].filter(Boolean).join(' ');
  return (
    <li ref={sortable?.setNodeRef} aria-hidden={placeholder} inert={placeholder} className={flex({
      align: 'center', justify: 'space-between', listStyle: 'none', bg: 'white', pr: '1.1rem',
      rounded: '0.8rem', shadow: '0 0 0 1px rgba(63, 63, 68, 0.05), 0 1px 3px 0 rgba(34, 33, 81, 0.15)',
      w: '100%', '&:not(:last-child)': { mb: '1rem' },
    })} style={{
      position: placeholder ? 'absolute' : undefined,
      opacity: placeholder ? 0.4 : sortable?.isDragging ? (sortable.overIndex >= 0 ? 0.4 : 0) : undefined,
      transform: shift ? 'translateY(var(--insert-space))' : CSS.Transform.toString(sortable?.transform ?? null),
      transition: shift ? 'transform 150ms ease' : sortable?.transition,
    }}>
      <button {...sortable?.attributes} {...sortable?.listeners} ref={sortable?.setActivatorNodeRef} type="button"
        aria-label={`Déplacer l’ingrédient : ${label}`}
        className={css({
          w: '100%', p: '0.55rem 0 0.55rem 1.1rem', textAlign: 'left', overflowWrap: 'anywhere',
          cursor: 'grab', touchAction: 'none',
        })}>{amount && <><b>{amount}</b>{' '}</>}{description}</button>
      <div className={center({ gap: '0 0.4rem' })}>
        <Button type="button" circle visual="grey" color="edit" aria-label={`Modifier l’ingrédient : ${label}`} onClick={edit}>
          <span aria-hidden="true" className={cx('material-icons-round', css({ fontSize: '1.2rem!' }))}>edit</span>
        </Button>
        <Button type="button" circle visual="grey" color="danger" aria-label={`Supprimer l’ingrédient : ${label}`} onClick={remove}>
          <span aria-hidden="true" className={cx('material-icons-round', css({ fontSize: '1.2rem!' }))}>clear</span>
        </Button>
      </div>
    </li>
  );
}

type IngredientGroupProps = {
  group: Group; children: ReactNode;
  edit?: () => void; remove?: () => void;
};

function IngredientGroup(props: IngredientGroupProps) {
  const sortable = useSortable({ id: groupId(props.group.id) });
  return <IngredientGroupView {...props} sortable={sortable} />;
}

function IngredientGroupView({ group, children, edit, remove, sortable }: IngredientGroupProps & {
  sortable?: ReturnType<typeof useSortable>;
}) {
  return (
    <section ref={sortable?.setNodeRef} aria-label={group.name} className={css({
      border: '1px solid rgba(0,0,0,.1)', rounded: '1rem',
      '&:not(:last-child)': { mb: '1.5rem' },
    })} style={{
      opacity: sortable?.isDragging ? 0 : undefined,
      transform: CSS.Transform.toString(sortable?.transform ?? null), transition: sortable?.transition,
    }}>
      <div className={flex({
        justify: 'space-between', align: 'center', p: '0.4rem 0.6rem 0.4rem 1rem',
        borderBottom: '1px solid rgba(0,0,0,.1)', bg: 'white', rounded: '1rem 1rem 0 0', fontSize: '1.1rem',
      })}>
        <span className={css({ overflowWrap: 'anywhere', minW: 0 })}>{group.name}</span>
        <div className={flex({ align: 'center' })}>
          <Button type="button" circle visual="grey" color="edit" aria-label={`Modifier le groupe : ${group.name}`} onClick={edit}>
            <span aria-hidden="true" className={cx('material-icons-round', css({ fontSize: '1.2rem!' }))}>edit</span>
          </Button>
          <Button type="button" circle visual="grey" color="danger" ml="0.7rem"
            aria-label={`Supprimer le groupe : ${group.name}`} onClick={remove}>
            <span aria-hidden="true" className={cx('material-icons-round', css({ fontSize: '1.2rem!' }))}>clear</span>
          </Button>
          <Button {...sortable?.attributes} {...sortable?.listeners} ref={sortable?.setActivatorNodeRef}
            type="button" visual="grey" ml="0.7rem" p="0.6rem 0.3rem" rounded="0.3rem!" cursor="grab"
            touchAction="none" aria-label={`Déplacer le groupe : ${group.name}`}>
            <span aria-hidden="true" className={cx('material-icons-round', css({ fontSize: '1.2rem!' }))}>drag_indicator</span>
          </Button>
        </div>
      </div>
      {children}
    </section>
  );
}

const groupBody = css({
  p: '0.8rem 1rem', bg: '#f9f9f9', rounded: '0 0 0.8rem 0.8rem',
  '&[data-over=true]': { bg: '#f3f3f3' },
});

// Keep the preview independent of the current list, even over gaps or another group.
function IngredientPreview({ draft, options }: { draft: RecipeDraft; options: EditorOptions }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  useDndMonitor({
    onDragStart: ({ active }) => setActiveId(String(active.id)),
    onDragEnd: () => setActiveId(null),
    onDragCancel: () => setActiveId(null),
  });
  if (!activeId) return <DragOverlay dropAnimation={null} />;
  const group = draft.groups.find(row => groupId(row.id) === activeId);
  const items = draft.ingredients.filter(row => group ? row.groupId === group.id : itemId(row.id) === activeId);
  const cards = items.length ? (
    <ul>{items.map(item => <IngredientCardView key={item.id} item={item} options={options} />)}</ul>
  ) : <p className={secondary}>Ce groupe ne contient aucun ingrédient</p>;

  return (
    <DragOverlay dropAnimation={null}>
      <div aria-hidden="true" inert>
        {group ? (
          <IngredientGroupView group={group}>
            <div className={groupBody}>{cards}</div>
          </IngredientGroupView>
        ) : cards}
      </div>
    </DragOverlay>
  );
}

function IngredientContainer({ id, items, children }: { id: string; items: Ingredient[]; children: ReactNode }) {
  const ids = items.map(item => itemId(item.id));
  const { setNodeRef, isOver, active, over } = useDroppable({ id: containerId(id), data: { items: ids } });
  const receiving = active && String(active.id).startsWith('ingredient:') && !ids.includes(String(active.id))
    && (isOver || ids.includes(String(over?.id)));
  const space = receiving ? `calc(${active.rect.current.initial?.height ?? 0}px + 1rem)` : undefined;
  const append = receiving && isOver && (
    <IngredientCardView item={active.data.current?.ingredient} options={active.data.current?.options} placeholder />
  );
  // Use the heading as a drop target without inserting space above the groups.
  if (!id && !items.length) {
    return (
      <div className={css({ position: 'relative' })}>
        <div ref={setNodeRef} data-over={isOver} className={css({
          position: 'absolute', bottom: '100%', w: '100%', h: '1.5rem', pointerEvents: 'none',
          '&[data-over=true]': { borderBottom: '2px solid currentColor' },
        })}>
          {append && <ul className={css({ position: 'relative' })}>{append}</ul>}
        </div>
      </div>
    );
  }
  return (
    <div ref={setNodeRef} data-over={isOver} className={id ? groupBody : css({ m: '1.2rem 0 1.5rem' })}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {items.length > 0 || append ? (
          <ul className={css({ position: 'relative' })}
            style={{ '--insert-space': space, paddingBottom: space } as React.CSSProperties}>
            {children}
            {append}
          </ul>
        ) : <p className={secondary}>Ce groupe ne contient aucun ingrédient</p>}
      </SortableContext>
    </div>
  );
}

function GroupFields({ group, items, options, save, close }: {
  group?: Group; items: Ingredient[]; options: EditorOptions;
  save: (name: string, members: Set<string>) => void; close: () => void;
}) {
  const [name, setName] = useState(group?.name ?? '');
  const [members, setMembers] = useState(() => new Set(items.filter(item => item.groupId === group?.id).map(item => item.id)));
  const [error, setError] = useState('');
  const available = items.filter(item => !item.groupId || item.groupId === group?.id);

  function submit() {
    if (!name.trim() || !members.size) {
      setError(!name.trim() ? 'Nomme le groupe.' : 'Choisissez au moins 1 ingrédient');
      return;
    }
    save(name.trim(), members);
    close();
  }

  return (
    <EditorDialog title={group ? 'Modifier un groupe' : 'Créer un groupe'} close={close}>
      <UnderlineInput label="Nom du groupe" value={name} onChange={event => setName(event.currentTarget.value)}
        onKeyDown={event => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            event.preventDefault();
            submit();
          }
        }} maxLength={100} className={css({ display: 'block', w: '100%' })} />
      <i className={css({ fontSize: '0.85rem', color: '#6b7280', fontStyle: 'italic' })}>
        Exemple : Pour la sauce, Pour la marinade...
      </i>
      <p className={cx(text, css({ m: '0.7rem 0 .5rem' }))}><b>Ingrédients dans le groupe :</b></p>
      {error && <p role="alert" className={css({ color: 'danger' })}>{error}</p>}
      {available.map(item => {
        const { amount, description } = editorIngredientText(item, options);
        return (
          <label key={item.id} className={css({ display: 'block', mt: '0.2rem', fontSize: 'text' })}>
            <input type="checkbox" checked={members.has(item.id)} className={css({
              w: 'auto', m: '0 0.6rem 0 0', verticalAlign: 'middle', WebkitAppearance: 'checkbox',
            })} onChange={event => {
              const checked = event.currentTarget.checked;
              setMembers(previous => {
                const next = new Set(previous);
                if (checked) next.add(item.id);
                else next.delete(item.id);
                return next;
              });
            }} />
            {amount && <><b>{amount}</b>{' '}</>}{description}
          </label>
        );
      })}
      <div className={flex({ align: 'center', gap: '0.5rem', mt: '0.8rem' })}>
        <Button type="button" size="smd" onClick={submit}>{group ? 'Modifier' : 'Créer'}</Button>
        <Button type="button" size="smd" visual="semiTransparent" onClick={close}>Annuler</Button>
      </div>
    </EditorDialog>
  );
}

export function EditorIngredientGroups({ draft, options, patch }: {
  draft: RecipeDraft; options: EditorOptions; patch: (change: Partial<RecipeDraft>) => void;
}) {
  const [editing, setEditing] = useState<Editing | null>(null);
  const close = () => setEditing(null);
  const contextId = useId();
  const sensors = useSensors(useSensor(MouseSensor), useSensor(TouchSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  function reorder({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    if (String(active.id).startsWith('group:')) {
      const from = draft.groups.findIndex(group => groupId(group.id) === active.id);
      const to = draft.groups.findIndex(group => groupId(group.id) === over.id);
      if (from >= 0 && to >= 0) patch({ groups: arrayMove(draft.groups, from, to) });
      return;
    }

    const from = draft.ingredients.findIndex(item => itemId(item.id) === active.id);
    if (from === -1) return;
    const to = draft.ingredients.findIndex(item => itemId(item.id) === over.id);
    if (to >= 0) {
      const target = draft.ingredients[to];
      if (draft.ingredients[from].groupId === target.groupId) {
        patch({ ingredients: arrayMove(draft.ingredients, from, to) });
        return;
      }
      const ingredients = draft.ingredients.filter((_, index) => index !== from);
      ingredients.splice(ingredients.indexOf(target), 0, { ...draft.ingredients[from], groupId: target.groupId });
      patch({ ingredients });
    } else {
      const id = ['', ...draft.groups.map(group => group.id)].find(id => containerId(id) === over.id);
      if (id === undefined || draft.ingredients[from].groupId === id) return;
      const ingredient = { ...draft.ingredients[from], groupId: id };
      patch({ ingredients: [...draft.ingredients.filter(item => item.id !== ingredient.id), ingredient] });
    }
  }

  function cards(id: string) {
    const items = draft.ingredients.filter(item => item.groupId === id);
    return (
      <IngredientContainer id={id} items={items}>
        {items.map(item => <IngredientCard key={item.id} item={item} options={options}
          edit={() => setEditing({ mode: 'ingredient', item })}
          remove={() => patch({ ingredients: draft.ingredients.filter(row => row.id !== item.id) })} />)}
      </IngredientContainer>
    );
  }

  return (
    <div className={cx('panda-ui', css({ fontFamily: 'default', color: 'black' }))}>
      <Block>
        <p className={text}><b>Créer un groupe d’ingrédients :</b></p>
        {draft.ingredients.length >= 2 ? (
          <Button size="md" py="0.6rem" mt="1.3rem" type="button" onClick={() => setEditing({ mode: 'create-group' })}>
            Créer un groupe
          </Button>
        ) : <p className={secondary}>Vous devez ajouter au moins <b>2 ingrédients</b> pour pouvoir créer un groupe</p>}
      </Block>
      <Block>
        <p className={text}><b>Liste des groupes &amp; ingrédients :</b></p>
        {draft.ingredients.length === 0 && <p className={secondary}>Vous n’avez ajouté aucun ingrédient</p>}
        <DndContext id={contextId} sensors={sensors} collisionDetection={ingredientCollision} onDragEnd={reorder}>
          {cards('')}
          <SortableContext items={draft.groups.map(group => groupId(group.id))} strategy={verticalListSortingStrategy}>
            {draft.groups.map(group => (
              <IngredientGroup key={group.id} group={group}
                edit={() => setEditing({ mode: 'edit-group', group })}
                remove={() => {
                  if (!window.confirm(`Supprimer le groupe « ${group.name} » ? Ses ingrédients seront conservés sans groupe.`)) return;
                  patch({
                    groups: draft.groups.filter(row => row.id !== group.id),
                    ingredients: draft.ingredients.map(item => item.groupId === group.id ? { ...item, groupId: '' } : item),
                  });
                }}>{cards(group.id)}</IngredientGroup>
            ))}
          </SortableContext>
          <IngredientPreview draft={draft} options={options} />
        </DndContext>
      </Block>
      {editing?.mode === 'ingredient' && <EditorDialog title="Modifier ingrédient" close={close}>
        <IngredientFields initial={editing.item} options={options} close={close}
          save={ingredient => patch({ ingredients: draft.ingredients.map(item => item.id === ingredient.id ? ingredient : item) })} />
      </EditorDialog>}
      {editing && editing.mode !== 'ingredient' && <GroupFields
        group={editing.mode === 'edit-group' ? editing.group : undefined} items={draft.ingredients} options={options}
        close={close} save={(name, members) => {
          const id = editing.mode === 'edit-group' ? editing.group.id : crypto.randomUUID();
          patch({
            groups: editing.mode === 'edit-group'
              ? draft.groups.map(group => group.id === id ? { id, name } : group)
              : [...draft.groups, { id, name }],
            ingredients: draft.ingredients.map(item => {
              if (members.has(item.id)) return { ...item, groupId: id };
              return item.groupId === id ? { ...item, groupId: '' } : item;
            }),
          });
        }} />}
    </div>
  );
}
