'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ingredientsSchema, informationSchema, preparationSchema, slugFromTitle,
  type EditorOptions, type RecipeDraft,
} from '../editor/recipe-draft';

const blankDraft: RecipeDraft = {
  title: '', slug: '', categoryId: '', cookTime: '',
  servings: '', servingsUnit: '', groups: [], ingredients: [], steps: [], removePhoto: false,
};
const stages = ['Informations', 'Ingrédients', 'Préparation', 'Aperçu'];
const stageSchemas = [informationSchema, ingredientsSchema, preparationSchema];

type Props = {
  options: EditorOptions;
  action: (previous: string | null, formData: FormData) => Promise<string>;
  initial?: RecipeDraft;
  currentPhoto?: string;
};

function changeRow<T>(items: T[], index: number, patch: Partial<T>) {
  return items.map((item, current) => current === index ? { ...item, ...patch } : item);
}

function moveRow<T>(items: T[], index: number, direction: -1 | 1) {
  const next = index + direction;
  if (next < 0 || next >= items.length) return items;
  const copy = items.slice();
  [copy[index], copy[next]] = [copy[next], copy[index]];
  return copy;
}

function RowActions({ index, total, name, move, remove }: {
  index: number; total: number; name: string; move: (direction: -1 | 1) => void; remove: () => void;
}) {
  return (
    <div className="editor-actions">
      <button type="button" disabled={index === 0} onClick={() => move(-1)} aria-label={`Monter ${name}`}>Monter</button>
      <button type="button" disabled={index === total - 1} onClick={() => move(1)} aria-label={`Descendre ${name}`}>Descendre</button>
      <button type="button" onClick={remove} aria-label={`Retirer ${name}`}>Retirer</button>
    </div>
  );
}

function Preview({ draft, options, photo }: { draft: RecipeDraft; options: EditorOptions; photo?: string }) {
  const sections = [{ id: '', name: 'Sans groupe' }, ...draft.groups];
  const category = options.categories.find(value => value.id === draft.categoryId);
  return (
    <section className="admin-block editor-preview">
      <h3>{draft.title}</h3>
      {photo && <Image src={photo} alt="Aperçu de la photo" width={960} height={720} className="detail-image" unoptimized />}
      {draft.cookTime && <p>Temps de cuisson <strong>{draft.cookTime} min</strong></p>}
      {category && <p>Catégorie {category.name}</p>}
      <h4>Ingrédients</h4>
      <p>{draft.servings} {draft.servingsUnit}</p>
      {sections.map(group => {
        const ingredients = draft.ingredients.filter(item => item.groupId === group.id);
        if (!ingredients.length) return null;
        return (
          <section key={group.id}>
            {group.id && <h5>{group.name}</h5>}
            <ul>
              {ingredients.map(item => {
                const quantity = Number(item.quantity.replace(',', '.'));
                const ingredient = options.ingredients.find(row => row.id === item.detailsId);
                const unit = options.units.find(row => row.id === item.unitId);
                const label = quantity >= 2 && ingredient?.plural ? ingredient.plural : ingredient?.name;
                const unitLabel = unit?.symbol || (quantity >= 2 ? unit?.plural : unit?.singular);
                const words = [item.quantity, unitLabel, item.preposition, label, item.additionalInfo];
                return <li key={item.id}>{words.filter(Boolean).join(' ')}</li>;
              })}
            </ul>
          </section>
        );
      })}
      <h4>Préparation</h4>
      <ol>
        {draft.steps.map(item => (
          <li key={item.id}><ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>{item.content}</ReactMarkdown></li>
        ))}
      </ol>
    </section>
  );
}

export function RecipeEditor({ options, action, initial, currentPhoto }: Props) {
  const [draft, setDraft] = useState(initial ?? blankDraft);
  const [step, setStep] = useState(0);
  const [reachedStep, setReachedStep] = useState(0);
  const [slugEdited, setSlugEdited] = useState(Boolean(initial));
  const [validation, setValidation] = useState('');
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [serverError, submit, pending] = useActionState<string | null, FormData>(action, null);
  const stageHeading = useRef<HTMLHeadingElement>(null);
  const patch = (change: Partial<RecipeDraft>) => setDraft(previous => ({ ...previous, ...change }));

  useEffect(() => {
    stageHeading.current?.focus();
  }, [step]);

  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.url);
  }, [photo]);

  const previewPhoto = photo?.url ?? (draft.removePhoto ? undefined : currentPhoto);

  function goToStage(index: number) {
    setValidation('');
    setStep(index);
  }

  function next() {
    const result = stageSchemas[step]?.safeParse(draft);
    if (step === 0 && photo && photo.file.size > 1024 * 1024) {
      setValidation('Choisis une photo de 1 Mo maximum.');
    } else if (result && !result.success) {
      setValidation(result.error.issues[0]?.message ?? 'Complète cette étape.');
    } else {
      setReachedStep(Math.max(reachedStep, step + 1));
      goToStage(step + 1);
    }
  }

  return (
    <form className="recipe-editor" action={formData => {
      if (photo) formData.set('photo', photo.file);
      submit(formData);
    }} onSubmit={event => {
      if (step < stages.length - 1) {
        event.preventDefault();
        next();
      }
    }}>
      <input type="hidden" name="draft" value={JSON.stringify(draft)} />
      <ol className="editor-progress" aria-label="Étapes de la recette">
        {stages.map((stage, index) => (
          <li key={stage} data-completed={index < reachedStep}>
            <button type="button" aria-label={stage} aria-current={index === step ? 'step' : undefined}
              disabled={pending || index === step || index > reachedStep || index > step + 1}
              onClick={() => index > step ? next() : goToStage(index)}>
              <span className="editor-step-number">{index + 1}</span>
              <span className="editor-step-label">{stage}</span>
            </button>
          </li>
        ))}
      </ol>
      <h2 ref={stageHeading} tabIndex={-1}>{stages[step]}</h2>
      <div hidden={step !== 0}>
        <label>Titre
          <input value={draft.title} maxLength={200} onChange={event => {
            const title = event.target.value;
            patch(slugEdited ? { title } : { title, slug: slugFromTitle(title) });
          }} />
        </label>
        <label>Lien de la recette
          <input value={draft.slug} maxLength={200} onChange={event => {
            setSlugEdited(true);
            patch({ slug: event.target.value });
          }} />
        </label>
        <label>Photo (1 Mo maximum)
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={event => {
            const file = event.target.files?.[0];
            setPhoto(file ? { file, url: URL.createObjectURL(file) } : null);
          }} />
        </label>
        {previewPhoto && <Image src={previewPhoto} alt="Photo sélectionnée" width={960} height={720} className="editor-photo" unoptimized />}
        {currentPhoto && <label className="checkbox-field">
          <input type="checkbox" checked={draft.removePhoto} onChange={event => patch({ removePhoto: event.target.checked })} />
          Retirer la photo actuelle
        </label>}
        <label>Catégorie
          <select value={draft.categoryId} onChange={event => patch({ categoryId: event.target.value })}>
            <option value="">Sans catégorie</option>
            {options.categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label>Temps de cuisson (en minutes)
          <input inputMode="numeric" value={draft.cookTime} onChange={event => patch({ cookTime: event.target.value })} />
        </label>
      </div>

      {step === 1 && <div>
        <label>Nombre de portions
          <input value={draft.servings} onChange={event => patch({ servings: event.target.value })} />
        </label>
        <label>Unité des portions
          <input value={draft.servingsUnit} onChange={event => patch({ servingsUnit: event.target.value })} />
        </label>
        {draft.groups.map((group, index) => (
          <fieldset key={group.id}>
            <legend>Groupe {index + 1}</legend>
            <label>Nom du groupe
              <input value={group.name} onChange={event => patch({
                groups: changeRow(draft.groups, index, { name: event.target.value }),
              })} />
            </label>
            <RowActions index={index} total={draft.groups.length} name={`le groupe ${index + 1}`}
              move={direction => patch({ groups: moveRow(draft.groups, index, direction) })}
              remove={() => patch({
                groups: draft.groups.filter(row => row.id !== group.id),
                ingredients: draft.ingredients.map(row => row.groupId === group.id ? { ...row, groupId: '' } : row),
              })}
            />
          </fieldset>
        ))}
        <button type="button" onClick={() => patch({
          groups: [...draft.groups, { id: crypto.randomUUID(), name: '' }],
        })}>Ajouter un groupe</button>

        {draft.ingredients.map((item, index) => {
          const change = (fields: Partial<typeof item>) => patch({ ingredients: changeRow(draft.ingredients, index, fields) });
          return (
            <fieldset key={item.id}>
              <legend>Ingrédient {index + 1}</legend>
              <label>Nom de l’ingrédient
                <select value={item.detailsId} onChange={event => change({ detailsId: event.target.value })}>
                  <option value="">Choisir un ingrédient</option>
                  {options.ingredients.map(value => <option key={value.id} value={value.id}>{value.name}</option>)}
                </select>
              </label>
              <label>Quantité
                <input inputMode="decimal" value={item.quantity} onChange={event => change({ quantity: event.target.value })} />
              </label>
              <label>Unité
                <select value={item.unitId} onChange={event => change({ unitId: event.target.value })}>
                  <option value="">Sans unité</option>
                  {options.units.map(unit => (
                    <option key={unit.id} value={unit.id}>{unit.singular}{unit.symbol ? ` (${unit.symbol})` : ''}</option>
                  ))}
                </select>
              </label>
              <label>Groupe
                <select value={item.groupId} onChange={event => change({ groupId: event.target.value })}>
                  <option value="">Sans groupe</option>
                  {draft.groups.map((group, current) => (
                    <option key={group.id} value={group.id}>{group.name || `Groupe ${current + 1}`}</option>
                  ))}
                </select>
              </label>
              <label>Préposition
                <input value={item.preposition} onChange={event => change({ preposition: event.target.value })} />
              </label>
              <label>Précision
                <input value={item.additionalInfo} onChange={event => change({ additionalInfo: event.target.value })} />
              </label>
              <RowActions index={index} total={draft.ingredients.length} name={`l’ingrédient ${index + 1}`}
                move={direction => patch({ ingredients: moveRow(draft.ingredients, index, direction) })}
                remove={() => patch({ ingredients: draft.ingredients.filter(row => row.id !== item.id) })}
              />
            </fieldset>
          );
        })}
        <button type="button" onClick={() => patch({
          ingredients: [...draft.ingredients, {
            id: crypto.randomUUID(), detailsId: '', groupId: '', unitId: '',
            quantity: '', preposition: '', additionalInfo: '',
          }],
        })}>Ajouter un ingrédient</button>
      </div>}

      {step === 2 && <div>
        {draft.steps.map((item, index) => (
          <fieldset key={item.id}>
            <legend>Étape {index + 1}</legend>
            <label>Instructions
              <textarea rows={5} value={item.content} onChange={event => patch({
                steps: changeRow(draft.steps, index, { content: event.target.value }),
              })} />
            </label>
            <RowActions index={index} total={draft.steps.length} name={`l’étape ${index + 1}`}
              move={direction => patch({ steps: moveRow(draft.steps, index, direction) })}
              remove={() => patch({ steps: draft.steps.filter(row => row.id !== item.id) })}
            />
          </fieldset>
        ))}
        <button type="button" onClick={() => patch({
          steps: [...draft.steps, { id: crypto.randomUUID(), content: '' }],
        })}>Ajouter une étape</button>
      </div>}

      {step === 3 && <Preview draft={draft} options={options} photo={previewPhoto} />}

      {(validation || (step === 3 && serverError)) && <p className="editor-error" role="alert">{validation || serverError}</p>}
      <div className="editor-actions editor-navigation">
        {step > 0 && <button type="button" disabled={pending} onClick={() => goToStage(step - 1)}>Précédent</button>}
        {step < 3
          ? <button className="recipe-link" type="submit">Suivant</button>
          : <button className="recipe-link" type="submit" disabled={pending}>{pending ? 'Enregistrement…' : 'Enregistrer la recette'}</button>}
      </div>
    </form>
  );
}
