'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { css, cx } from '../styled-system/css';
import { flex } from '../styled-system/patterns';
import { EditorProgress } from './editor-progress';
import { EditorInformation } from './editor-information';
import { EditorIngredientEntry } from './editor-ingredient-entry';
import { EditorIngredientGroups } from './editor-ingredient-groups';
import { EditorPreparation } from './editor-preparation';
import { EditorPreview } from './editor-preview';
import { Button } from './ui/button';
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
      <EditorProgress stages={stages} step={step} reachedStep={reachedStep} pending={pending}
        select={index => index > step ? next() : goToStage(index)} />
      <h2 ref={stageHeading} tabIndex={-1} className={cx('editor-stage-title', css({
        m: '2rem 0 1rem', fontSize: 'pageTitle', fontWeight: '600',
      }))}>{stages[step]}</h2>
      <EditorInformation draft={draft} categories={options.categories} hidden={step !== 0}
        photo={previewPhoto} canRestorePhoto={Boolean(currentPhoto && draft.removePhoto && !photo)} patch={patch}
        changeTitle={title => patch(slugEdited ? { title } : { title, slug: slugFromTitle(title) })}
        changeSlug={slug => {
          setSlugEdited(true);
          patch({ slug });
        }}
        changePhoto={file => setPhoto(file ? { file, url: URL.createObjectURL(file) } : null)}
        removePhoto={() => {
          setPhoto(null);
          if (!photo && currentPhoto) patch({ removePhoto: true });
        }}
        restorePhoto={() => patch({ removePhoto: false })} />

      {step === 1 && <>
        <EditorIngredientEntry draft={draft} options={options} patch={patch} />
        <EditorIngredientGroups draft={draft} options={options} patch={patch} />
      </>}

      {step === 2 && <EditorPreparation steps={draft.steps} setSteps={steps => patch({ steps })} />}

      {step === 3 && <EditorPreview draft={draft} options={options} photo={previewPhoto} />}

      {(validation || (step === 3 && serverError)) && <p className="editor-error" role="alert">{validation || serverError}</p>}
      <div className={cx('panda-ui editor-navigation', flex({
        justify: 'space-between', gap: '0 0.5rem', m: '1.6rem 0 2rem',
      }))}>
        {step > 0 && <Button size="md" visual="outline" type="button" disabled={pending}
          data-disabled={pending} onClick={() => goToStage(step - 1)}>Précédent</Button>}
        {step < 3
          ? <Button size="md" ml="auto" type="submit">Suivant</Button>
          : <Button size="md" type="submit" disabled={pending} data-disabled={pending}>
              {pending ? 'Enregistrement…' : initial ? 'Modifier la recette' : 'Créer la recette'}
            </Button>}
      </div>
    </form>
  );
}
