import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useLayoutEffect } from 'react';
import { expect, test, vi } from 'vitest';
import type { RecipeWithId } from '../types/recipe';
import {
  RecipeMultiStepFormProvider,
  useRecipeMultiStepForm,
} from './RecipeMultiStepFormContext';

vi.mock('../helpers/recipe.helpers', () => ({
  generateRecipeKey: () => 'new-recipe',
}));

vi.mock('../helpers/firebase.helpers', () => ({
  getRecipeImgUrl: (name: string) => `/images/${name}`,
}));

const recipe: RecipeWithId = {
  id: 'salade',
  title: 'Salade',
  slug: 'salade',
  imageName: 'salade.png',
  categoryId: false,
  cookTimeInMins: false,
  nbServings: '2',
  servingsUnit: 'personnes',
  ingredients: {},
  steps: {},
  createdAt: 0,
};

function DraftTitle({ onLayout }: { onLayout?: (title: string) => void }) {
  const { recipeFormData, handleChange } = useRecipeMultiStepForm();

  useLayoutEffect(() => {
    onLayout?.(recipeFormData.title);
  }, [onLayout, recipeFormData.title]);

  return (
    <input
      aria-label='Titre'
      name='title'
      value={recipeFormData.title}
      onChange={handleChange}
    />
  );
}

test('prefills the title before the edit form becomes interactive', () => {
  const onLayout = vi.fn();
  render(
    <RecipeMultiStepFormProvider recipe={recipe}>
      <DraftTitle onLayout={onLayout} />
    </RecipeMultiStepFormProvider>,
  );

  expect(onLayout).toHaveBeenNthCalledWith(1, 'Salade');
});

test('retains the edited title when the recipes subscription returns a new snapshot', () => {
  const { rerender } = render(
    <RecipeMultiStepFormProvider recipe={recipe}>
      <DraftTitle />
    </RecipeMultiStepFormProvider>,
  );

  fireEvent.change(screen.getByRole('textbox', { name: 'Titre' }), {
    target: { value: 'Salade modifiée' },
  });
  rerender(
    <RecipeMultiStepFormProvider recipe={{ ...recipe }}>
      <DraftTitle />
    </RecipeMultiStepFormProvider>,
  );

  expect(screen.getByRole('textbox', { name: 'Titre' })).toHaveValue(
    'Salade modifiée',
  );
});
