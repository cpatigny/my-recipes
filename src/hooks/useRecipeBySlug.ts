import { useParams } from 'react-router-dom';
import { useRecipes } from '../contexts/RecipesContext';
import { useState, useEffect } from 'react';
import { RecipeWithId } from '../types/recipe';
import { getRecipeBySlug } from '../helpers/recipe.helpers';

export const useRecipeBySlug = () => {
  const [recipe, setRecipe] = useState<RecipeWithId | null>(null);
  const [noMatch, setNoMatch] = useState(false);

  const { recipes, recipesLoading } = useRecipes();
  const { slug } = useParams();

  useEffect(() => {
    if (!recipesLoading && slug) {
      const matchingRecipe = recipes ? getRecipeBySlug(slug, recipes) : null;
      setRecipe(matchingRecipe);
      setNoMatch(!matchingRecipe);
    }
  }, [recipes, recipesLoading, slug]);

  return { recipe, noMatch };
};
