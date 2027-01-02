import { formatIngredientParts } from '../catalog/shopping.ts';
import type { EditorOptions, RecipeDraft } from './recipe-draft.ts';

export function editorIngredientText(item: RecipeDraft['ingredients'][number], options: EditorOptions) {
  const ingredient = options.ingredients.find(row => row.id === item.detailsId);
  const unit = options.units.find(row => row.id === item.unitId);
  return formatIngredientParts({
    name: ingredient?.name ?? '',
    plural: ingredient?.plural ?? null,
    unitSymbol: unit?.symbol ?? null,
    unitSingular: unit?.singular ?? null,
    unitPlural: unit?.plural ?? null,
    quantity: item.quantity || null,
    preposition: item.preposition,
    additionalInfo: item.additionalInfo,
  }, Number(item.quantity.replace(',', '.')));
}
