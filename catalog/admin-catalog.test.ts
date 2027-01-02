import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readCatalogFields } from './admin-catalog.ts';
import { categoryHref } from './browse.ts';

function form(label: string, secondary = '', symbol?: string) {
  const data = new FormData();
  data.set('label', label);
  data.set('secondary', secondary);
  if (symbol !== undefined) data.set('symbol', symbol);
  return data;
}

test('category links derive from the label unless a valid slug is supplied', () => {
  assert.deepEqual(readCatalogFields('categories', form(' Œufs d’été ')),
    { label: 'Œufs d’été', secondary: 'oeufs-d-ete', symbol: null });
  assert.equal(readCatalogFields('categories', form('Plat', 'mes-plats'))?.secondary, 'mes-plats');
  for (const slug of ['a/b', 'a--b', 'Été']) assert.equal(readCatalogFields('categories', form('Plat', slug)), null);
  assert.equal(categoryHref('été / plat'), '/categorie/%C3%A9t%C3%A9%20%2F%20plat');
});

test('only units need a plural and support a symbol', () => {
  assert.equal(readCatalogFields('units', form('gramme')), null);
  assert.deepEqual(readCatalogFields('units', form('gramme', ' grammes ', ' g ')),
    { label: 'gramme', secondary: 'grammes', symbol: 'g' });
  assert.equal(readCatalogFields('units', form('gramme', 'grammes'))?.symbol, null);
  assert.deepEqual(readCatalogFields('ingredients', form('sel', '', 'g')),
    { label: 'sel', secondary: null, symbol: null });
  assert.equal(readCatalogFields('ingredients', form('  ')), null);
  assert.equal(readCatalogFields('units', form('gramme', 'grammes', 'g'.repeat(26))), null);
});
