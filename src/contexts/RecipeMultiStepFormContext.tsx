import { createContext, useContext, useState } from 'react';
import { Updater, useImmer } from 'use-immer';
import { getRecipeImgUrl } from '../helpers/firebase.helpers';
import { generateRecipeKey } from '../helpers/recipe.helpers';
import {
  Step,
  useMultiStepForm,
  UseMultiStepFormReturn,
} from '../hooks/useMultiStepForm';
import { RecipeFormData, RecipeWithId } from '../types/recipe';

export type FormElements =
  | HTMLInputElement
  | HTMLTextAreaElement
  | HTMLSelectElement;

interface RecipeMultiStepFormContextValues extends UseMultiStepFormReturn {
  recipeFormData: RecipeFormData;
  setRecipeFormData: Updater<RecipeFormData>;
  previewImageSrc: string | null;
  setPreviewImageSrc: React.Dispatch<React.SetStateAction<string | null>>;
  imageFile: File | null;
  setImageFile: React.Dispatch<React.SetStateAction<File | null>>;
  recipeId: string;
  handleChange: (e: React.ChangeEvent<FormElements>) => void;
  isEditMode: boolean;
  oldImageName: string | false;
  recipe?: RecipeWithId | null;
}

const RecipeMultiStepFormContext =
  createContext<RecipeMultiStepFormContextValues | null>(null);

interface ProviderProps {
  recipe?: RecipeWithId | null;
  children: React.ReactNode;
}

const DEFAULT_DATA: RecipeFormData = {
  title: '',
  slug: '',
  imageName: false,
  categoryId: false,
  cookTimeInMins: false,
  nbServings: '',
  servingsUnit: '',
  groups: null,
  ingredients: {},
  steps: {},
  createdAt: false,
};

export const RecipeMultiStepFormProvider = ({
  recipe,
  children,
}: ProviderProps) => {
  // Keep the draft independent of subsequent database snapshots.
  const [initialRecipe] = useState(recipe);
  const { id: initialRecipeId, ...initialData } = initialRecipe ?? {
    id: undefined,
  };
  const [recipeFormData, setRecipeFormData] = useImmer<RecipeFormData>(() => ({
    ...DEFAULT_DATA,
    ...initialData,
  }));
  const oldImageName = initialRecipe?.imageName ?? false;
  const [previewImageSrc, setPreviewImageSrc] = useState(() =>
    oldImageName ? getRecipeImgUrl(oldImageName) : null,
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [recipeId] = useState(() => initialRecipeId ?? generateRecipeKey());

  const isEditMode = !!initialRecipe;

  const steps: Step[] = [
    {
      title: 'Informations',
      formId: 'informations',
    },
    {
      title: 'Ingrédients',
      formId: 'ingredients',
    },
    {
      title: 'Préparation',
      formId: 'preparation',
    },
    {
      title: 'Aperçu',
      formId: 'preview',
    },
  ];

  const multiStepFormController = useMultiStepForm(steps, isEditMode);

  const handleChange = (e: React.ChangeEvent<FormElements>) => {
    const { value, name } = e.currentTarget;
    setRecipeFormData({ ...recipeFormData, [name]: value });
  };

  const providerValue = {
    ...multiStepFormController,
    recipeFormData,
    setRecipeFormData,
    previewImageSrc,
    setPreviewImageSrc,
    imageFile,
    setImageFile,
    recipeId,
    handleChange,
    isEditMode,
    oldImageName,
    recipe: initialRecipe,
  };

  return (
    <RecipeMultiStepFormContext.Provider value={providerValue}>
      {children}
    </RecipeMultiStepFormContext.Provider>
  );
};

export const useRecipeMultiStepForm = () => {
  const context = useContext(RecipeMultiStepFormContext);

  if (!context) {
    throw new Error(
      'useRecipeMultiStepForm must be used within a RecipeMultiStepFormProvider',
    );
  }

  return context;
};
