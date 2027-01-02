import { expect, test } from '@playwright/test';

test('les recettes et les courses restent utilisables sans les photos', async ({ page }) => {
  let failure: number | 'offline' = 429;
  await page.route('**/_next/image?**', route => failure === 'offline'
    ? route.abort('internetdisconnected')
    : route.fulfill({ status: failure, body: '' }));

  await page.goto('/');
  const card = page.getByRole('link', { name: 'Voir la recette Carottes rôties au tahini' });
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator('.recipe-photo-placeholder')).toBeVisible();
  await expect(card).toHaveCSS('height', '350px');
  await page.getByRole('button', { name: /Ajouter à la liste de courses · Carottes/ }).click();

  failure = 503;
  await card.click();
  const frame = page.locator('.recipe-photo-frame');
  await expect(frame.locator('.recipe-photo-placeholder')).toBeVisible();
  const box = await frame.boundingBox();
  expect(box!.width).toBeGreaterThan(0);
  expect(box!.height).toBeCloseTo(box!.width, 0);
  await expect(page.getByRole('region', { name: 'Préparation' })).toBeVisible();

  failure = 404;
  await page.goto('/courses');
  await expect(page.getByRole('img', { name: 'Photo indisponible' })).toHaveCSS('width', '80px');
  const recipe = page.getByRole('link', { name: 'Carottes rôties au tahini' });
  failure = 'offline';
  await recipe.click();
  await expect(frame.locator('.recipe-photo-placeholder')).toBeVisible();

  await page.unroute('**/_next/image?**');
  await page.reload();
  await expect.poll(() => frame.locator('img').evaluate(node => (node as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
});
