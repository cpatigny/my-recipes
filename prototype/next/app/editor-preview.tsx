import { css, cx } from '../styled-system/css';
import { editorIngredientText } from '../editor/ingredient-text';
import type { EditorOptions, RecipeDraft } from '../editor/recipe-draft';
import { formatCookTime } from './recipe-presentation';
import { RecipeSteps } from './recipe-steps';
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
        const { amount, description } = editorIngredientText(item, options);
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
        <RecipeSteps steps={draft.steps} />
      </Block>
    </div>
  );
}
