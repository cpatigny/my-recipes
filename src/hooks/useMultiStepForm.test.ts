import { act, renderHook } from '@testing-library/react';
import { useMultiStepForm } from './useMultiStepForm';

const steps = [
  { title: 'Informations', formId: 'informations' },
  { title: 'Ingrédients', formId: 'ingredients' },
  { title: 'Préparation', formId: 'preparation' },
  { title: 'Aperçu', formId: 'preview' },
];

test('marks a step complete when advancing and retains progress when going back', () => {
  const { result } = renderHook(() => useMultiStepForm(steps, false));

  expect(result.current.completedStepIndexes).toEqual([]);
  act(() => result.current.next());
  expect(result.current.step.formId).toBe('ingredients');
  expect(result.current.completedStepIndexes).toEqual([0]);
  expect(result.current.lastCompletedStepIndex).toBe(0);

  act(() => result.current.back());
  expect(result.current.isFirstStep).toBe(true);
  expect(result.current.completedStepIndexes).toEqual([0]);
});

test('lets an existing recipe navigate directly to any form step', () => {
  const { result } = renderHook(() => useMultiStepForm(steps, true));

  expect(result.current.completedStepIndexes).toEqual([0, 1, 2, 3]);
  act(() => result.current.goTo(2));
  expect(result.current.step.formId).toBe('preparation');
  expect(result.current.isFirstStep).toBe(false);
  expect(result.current.isLastStep).toBe(false);
});

test('stays within the form when advancing or going back at either end', () => {
  const { result } = renderHook(() => useMultiStepForm(steps, false));

  act(() => result.current.back());
  expect(result.current.currentStepIndex).toBe(0);

  act(() => result.current.goTo(3));
  act(() => result.current.next());
  expect(result.current.currentStepIndex).toBe(3);
  expect(result.current.isLastStep).toBe(true);
});
