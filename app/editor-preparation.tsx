import {
  closestCorners, DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useEffect, useId, useRef, useState } from 'react';
import type { ComponentProps, CSSProperties, KeyboardEvent } from 'react';
import { css, cx } from '../styled-system/css';
import { center, flex } from '../styled-system/patterns';
import type { RecipeDraft } from '../editor/recipe-draft';
import { Block } from './ui/block';
import { Button } from './ui/button';

type Step = RecipeDraft['steps'][number];

const fieldStyle = css({
  bg: 'white', color: 'black', w: '100%', h: '10rem', rounded: '0.5rem', p: '0.6rem',
  border: '1px solid #e9e9e9', _focus: { borderColor: 'primary' },
});
const labelStyle = css({ display: 'block', fontSize: 'text' });
const stepRow = flex({
  align: 'center', justify: 'space-between', listStyle: 'none', bg: 'white', rounded: '0.8rem',
  shadow: '0 0 0 1px rgba(63, 63, 68, 0.05), 0 1px 3px 0 rgba(34, 33, 81, 0.15)', w: '100%',
  '&:not(:last-child)': { mb: '1rem' },
});

function StepCard({ step, drag, edit, remove }: {
  step: Step;
  drag?: ComponentProps<'button'>;
  edit?: () => void;
  remove?: () => void;
}) {
  return (
    <>
      <button {...drag} type="button" disabled={!drag} aria-label={`Déplacer l’étape : ${step.content}`}
        className={css({
          fontSize: '1rem', color: 'black', textAlign: 'left', overflowWrap: 'anywhere',
          p: '0.55rem 0 0.55rem 1.1rem', w: '100%', cursor: 'grab', touchAction: 'none',
        })}>{step.content}</button>
      <div className={center({ gap: '0 0.4rem', px: '1.1rem' })}>
        <Button type="button" circle visual="grey" color="edit" onClick={edit} disabled={!edit}
          aria-label={`Modifier l’étape : ${step.content}`}>
          <span aria-hidden="true" className={cx('material-icons-round', css({ fontSize: '1.2rem!' }))}>edit</span>
        </Button>
        <Button type="button" circle visual="grey" color="danger" onClick={remove} disabled={!remove}
          aria-label={`Supprimer l’étape : ${step.content}`}>
          <span aria-hidden="true" className={cx('material-icons-round', css({ fontSize: '1.2rem!' }))}>clear</span>
        </Button>
      </div>
    </>
  );
}

function SortableStep({ step, edit, remove }: { step: Step; edit: () => void; remove: () => void }) {
  const { setNodeRef, setActivatorNodeRef, listeners, transform, transition, attributes, isDragging } =
    useSortable({ id: step.id });
  const style: CSSProperties = {
    opacity: isDragging ? 0.4 : undefined,
    transform: CSS.Transform.toString(transform),
    transition,
  };
  return (
    <li ref={setNodeRef} style={style} className={stepRow}>
      <StepCard step={step} edit={edit} remove={remove}
        drag={{ ...attributes, ...listeners, ref: setActivatorNodeRef }} />
    </li>
  );
}

function submitOnEnter(event: KeyboardEvent<HTMLTextAreaElement>, submit: () => void) {
  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
    event.preventDefault();
    submit();
  }
}

function EditStep({ step, save, close }: { step: Step; save: (step: Step) => void; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [content, setContent] = useState(step.content);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function applyEdit() {
    if (!content.trim()) return;
    save({ ...step, content });
    ref.current?.close();
  }

  return (
    <dialog ref={ref} onClose={close} aria-labelledby="edit-step-title" className={css({
      m: 'auto', bg: 'white', p: '1.4rem 2rem', rounded: '1.25rem',
      w: 'calc(100% - 2rem)', maxW: '31.25rem', _backdrop: { bg: 'rgba(0,0,0,.2)' },
    })}>
      <h3 id="edit-step-title" className={css({ mb: '0.5rem', fontSize: '1.7rem', fontWeight: '600' })}>
        Modifier l’étape
      </h3>
      <label htmlFor="edit-step-content" className={labelStyle}>Étape</label>
      <textarea id="edit-step-content" className={fieldStyle} value={content}
        onChange={event => setContent(event.currentTarget.value)}
        onKeyDown={event => submitOnEnter(event, applyEdit)} maxLength={10000} />
      <div className={flex({ align: 'center', gap: '0 0.5rem', mt: '0.8rem' })}>
        <Button size="md" type="button" onClick={applyEdit}>Modifier</Button>
        <Button size="smd" type="button" visual="semiTransparent" onClick={() => ref.current?.close()}>Annuler</Button>
      </div>
    </dialog>
  );
}

export function EditorPreparation({ steps, setSteps }: { steps: Step[]; setSteps: (steps: Step[]) => void }) {
  const [newStep, setNewStep] = useState('');
  const [editing, setEditing] = useState<Step | null>(null);
  const [active, setActive] = useState<Step | null>(null);
  const contextId = useId();
  const sensors = useSensors(useSensor(MouseSensor), useSensor(TouchSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  function add() {
    if (!newStep.trim()) return;
    setSteps([...steps, { id: crypto.randomUUID(), content: newStep }]);
    setNewStep('');
  }

  function reorder({ active: dragged, over }: DragEndEvent) {
    setActive(null);
    if (!over || dragged.id === over.id) return;
    const from = steps.findIndex(step => step.id === dragged.id);
    const to = steps.findIndex(step => step.id === over.id);
    if (from >= 0 && to >= 0) setSteps(arrayMove(steps, from, to));
  }

  return (
    <div className={cx('panda-ui editor-preparation', css({ fontFamily: 'default' }))}>
      <Block>
        <h3 className={css({ fontWeight: 'bold', fontSize: '1.1rem', mb: '0.5rem' })}>Ajouter une étape</h3>
        <label htmlFor="step" className={labelStyle}>Étape</label>
        <textarea id="step" className={fieldStyle} value={newStep} maxLength={10000}
          onChange={event => setNewStep(event.currentTarget.value)} onKeyDown={event => submitOnEnter(event, add)} />
        <Button size="md" mt="0.6rem" type="button" onClick={add}>Ajouter une étape</Button>
      </Block>
      <Block>
        <h3 className={css({ fontWeight: 'bold', fontSize: '1.1rem' })}>liste des étapes</h3>
        {steps.length ? (
          <DndContext id={contextId} sensors={sensors} collisionDetection={closestCorners}
            onDragStart={event => setActive(steps.find(step => step.id === event.active.id) ?? null)}
            onDragEnd={reorder} onDragCancel={() => setActive(null)}>
            <SortableContext items={steps} strategy={verticalListSortingStrategy}>
              <ul className={css({ mt: '1rem' })}>
                {steps.map(step => <SortableStep key={step.id} step={step}
                  edit={() => setEditing(step)} remove={() => setSteps(steps.filter(item => item.id !== step.id))} />)}
              </ul>
            </SortableContext>
            <DragOverlay style={{ pointerEvents: 'none' }}>
              {active && <div className={cx(stepRow, css({
                transform: 'scale(1.05)', shadow: '0 19px 38px rgba(0,0,0,.20), 0 15px 12px rgba(0,0,0,.15)',
              }))} aria-hidden="true" inert><StepCard step={active} /></div>}
            </DragOverlay>
          </DndContext>
        ) : <p className={css({ fontSize: 'text', fontWeight: '300', color: 'text.disabled' })}>Aucune étape n’a été ajoutée</p>}
      </Block>
      {editing && <EditStep key={editing.id} step={editing}
        save={edited => setSteps(steps.map(step => step.id === edited.id ? edited : step))}
        close={() => setEditing(null)} />}
    </div>
  );
}
