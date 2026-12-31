import '@testing-library/jest-dom/vitest';
import { render, screen, within } from '@testing-library/react';
import { RecipeSteps } from './RecipeSteps';

test('renders saved preparation steps in position order', () => {
  const { container } = render(
    <RecipeSteps
      steps={{
        last: { position: 20, content: 'Assaisonner.' },
        first: { position: 5, content: 'Couper les tomates.' },
      }}
    />,
  );

  expect(
    screen
      .getAllByRole('heading', { level: 3 })
      .map(heading => heading.textContent),
  ).toEqual(['ÉTAPE 1', 'ÉTAPE 2']);
  expect(
    within(container)
      .getAllByRole('paragraph')
      .map(paragraph => paragraph.textContent),
  ).toEqual(['Couper les tomates.', 'Assaisonner.']);
});

test('renders the formatting saved in preparation steps', () => {
  render(
    <RecipeSteps
      steps={{ first: { position: 0, content: '**Mélanger** doucement.' } }}
    />,
  );

  expect(screen.getByText('Mélanger', { selector: 'strong' })).toBeVisible();
});
