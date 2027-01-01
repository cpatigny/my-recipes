import { Fragment } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { css, cx } from '../styled-system/css';
import { formatIngredientParts } from '../catalog/shopping';
import type { EditorOptions, RecipeDraft } from '../editor/recipe-draft';
import { formatCookTime } from './recipe-presentation';
import { Block } from './ui/block';

const sectionHeading = css({
  fontSize: 'clamp(1.6rem, 0.97rem + 2.24vw, 1.95rem)', fontWeight: '600', my: '1.9rem',
});
const text = css({ fontSize: 'text', color: 'text' });

function IngredientList({ ingredients, options }: {
  ingredients: RecipeDraft['ingredients'];
  options: EditorOptions;
}) {
  return (
    <ul className={css({ pl: '2.4rem' })}>
      {ingredients.map(item => {
        const ingredient = options.ingredients.find(row => row.id === item.detailsId);
        const unit = options.units.find(row => row.id === item.unitId);
        const { amount, description } = formatIngredientParts({
          name: ingredient?.name ?? '',
          plural: ingredient?.plural ?? null,
          unitSymbol: unit?.symbol ?? null,
          unitSingular: unit?.singular ?? null,
          unitPlural: unit?.plural ?? null,
          quantity: item.quantity || null,
          preposition: item.preposition,
          additionalInfo: item.additionalInfo,
        }, Number(item.quantity.replace(',', '.')));
        return (
          <li key={item.id} className={css({ listStyleType: 'disc' })}>
            <span className={css({ fontSize: 'text', color: 'black' })}>{amount && <><b>{amount}</b>{' '}</>}{description}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function EditorPreview({ draft, options, photo }: { draft: RecipeDraft; options: EditorOptions; photo?: string }) {
  const category = options.categories.find(value => value.id === draft.categoryId);
  const cookTime = Number(draft.cookTime);
  return (
    <div className={cx('panda-ui editor-preview', css({ fontFamily: 'default' }))}>
      <Block>
        <h2 className={css({ fontSize: 'pageTitle', fontWeight: '600', mb: '0.2rem' })}>{draft.title}</h2>
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element -- Local blobs and authenticated photos use their intrinsic sizes in the original preview.
          <img src={photo} alt="Aperçu de la photo" className={css({ mb: '0.6rem', color: 'black' })} />
        )}
        {cookTime > 0 && <p className={text}>Temps de cuisson : <b>{formatCookTime(cookTime)}</b></p>}
        <p className={text}>Catégorie : {category?.name ?? 'Aucune'}</p>
        <h3 className={sectionHeading}>Ingrédients</h3>
        <p className={text}>{draft.servings} {draft.servingsUnit} :</p>
        {draft.ingredients.length === 0 && <p className={css({ fontSize: 'text', fontWeight: '300', color: 'text.disabled' })}>
          Vous n’avez ajouté aucun ingrédient
        </p>}
        <IngredientList ingredients={draft.ingredients.filter(item => !item.groupId)} options={options} />
        {draft.groups.map(group => (
          <div key={group.id}>
            <p className={text}>{group.name} :</p>
            <IngredientList ingredients={draft.ingredients.filter(item => item.groupId === group.id)} options={options} />
          </div>
        ))}
        <h3 className={sectionHeading}>Préparation</h3>
        {draft.steps.map((item, index) => (
          <Fragment key={item.id}>
            <h3 className={css({
              fontSize: 'clamp(1.36rem, 1.1916rem + 0.8421vw, 1.56rem)', fontWeight: '700', m: '2.2rem 0 0.625rem',
            })}>ÉTAPE {index + 1}</h3>
            <div className={cx('editor-preview-instructions', css({
              '& p': { fontSize: '1.2rem', lineHeight: '150%', mt: '0.625rem', color: 'text' },
            }))}>
              <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>{item.content}</ReactMarkdown>
            </div>
          </Fragment>
        ))}
      </Block>
    </div>
  );
}
