import { useRef } from 'react';
import { RecipePicture } from './ui/recipe-picture';
import { css, cx } from '../styled-system/css';
import type { EditorOptions, RecipeDraft } from '../editor/recipe-draft';
import { Button } from './ui/button';

const fieldSpacing = css({ mt: '1.4rem' });
const label = css({ display: 'block', fontSize: 'text' });
const input = css({
  bg: 'white',
  rounded: 'lg',
  w: '100%',
  p: '0.5rem 0.625rem',
  border: '1px solid #e9e9e9',
  _focus: { borderColor: 'primary' },
});
const fileInput = css({
  '&::file-selector-button': {
    bg: '#f0f0f0',
    mr: '0.6rem',
    p: '0.2rem 1rem',
    rounded: 'sm',
    cursor: 'pointer',
    _hover: { bg: '#e3e3e3' },
  },
});

export function EditorInformation({
  draft, categories, hidden, photo, canRestorePhoto, patch, changeTitle, changeSlug,
  changePhoto, removePhoto, restorePhoto,
}: {
  draft: RecipeDraft;
  categories: EditorOptions['categories'];
  hidden: boolean;
  photo?: string;
  canRestorePhoto: boolean;
  patch: (change: Partial<RecipeDraft>) => void;
  changeTitle: (value: string) => void;
  changeSlug: (value: string) => void;
  changePhoto: (file: File | null) => void;
  removePhoto: () => void;
  restorePhoto: () => void;
}) {
  const picker = useRef<HTMLInputElement>(null);

  return (
    <div hidden={hidden} className={cx('panda-ui editor-information', css({ fontFamily: 'default' }))}>
      <div>
        <label htmlFor="title" className={label}>Titre</label>
        <input id="title" className={input} value={draft.title} maxLength={200}
          onChange={event => changeTitle(event.currentTarget.value)} />
      </div>
      <div className={fieldSpacing}>
        <label htmlFor="slug" className={label}>Slug</label>
        <input id="slug" className={input} value={draft.slug} maxLength={200}
          onChange={event => changeSlug(event.currentTarget.value)} />
      </div>
      <div className={css({ mt: '1.56rem' })}>
        <label htmlFor="image" className={label}>Sélectionner une image pour la recette</label>
        <input id="image" ref={picker} type="file" className={cx(input, fileInput)}
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={event => changePhoto(event.currentTarget.files?.[0] ?? null)} />
      </div>
      {photo && (
        <div className={css({ maxW: '25rem', pos: 'relative', mt: '2' })}>
          <Button type="button" visual="semiTransparent" color="blackAndWhite" circle
            aria-label="Retirer la photo sélectionnée"
            className={css({ pos: 'absolute', top: '0.5rem', right: '0.5rem' })}
            onClick={() => {
              if (picker.current) picker.current.value = '';
              removePhoto();
            }}>
            <span className="material-icons-round" aria-hidden="true">close</span>
          </Button>
          <RecipePicture src={photo} alt="Photo sélectionnée" width={960} height={720}
            placeholderClass={css({ w: '100%', aspectRatio: '4 / 3', bg: 'bg' })}
            className={css({ w: '100%', h: 'auto' })} unoptimized />
        </div>
      )}
      {canRestorePhoto && (
        <Button type="button" visual="outline" mt="2" onClick={restorePhoto}>Rétablir la photo actuelle</Button>
      )}
      <div className={fieldSpacing}>
        <label htmlFor="category" className={label}>Choisissez une catégorie</label>
        <select id="category" value={draft.categoryId} onChange={event => patch({ categoryId: event.currentTarget.value })}
          className={css({
            border: '1px solid #e9e9e9', p: '0.5rem 0.625rem', bg: 'white', color: 'black', rounded: 'lg', maxW: '100%',
          })}>
          <option value="">Aucune</option>
          {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </div>
      <div className={fieldSpacing}>
        <label htmlFor="cookTime" className={label}>Temps de cuisson (en minutes)</label>
        <input id="cookTime" inputMode="numeric" placeholder="0" value={draft.cookTime}
          className={cx(input, css({ _placeholder: { color: 'text', opacity: 1 } }))}
          onChange={event => patch({ cookTime: event.currentTarget.value })} />
      </div>
    </div>
  );
}
