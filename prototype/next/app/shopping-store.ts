'use client';

import { parseShoppingList, shoppingStorageKey, type ShoppingItem } from '../catalog/shopping';
import { readLocalPreference, useLocalValue, writeLocalPreference } from './local-preference';

export function useShoppingItems() {
  return parseShoppingList(useLocalValue(shoppingStorageKey));
}

export function patchShoppingList(update: (items: ShoppingItem[]) => ShoppingItem[]) {
  const items = parseShoppingList(readLocalPreference(shoppingStorageKey));
  writeLocalPreference(shoppingStorageKey, JSON.stringify(update(items)));
}
