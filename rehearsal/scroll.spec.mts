import { expect, test } from '@playwright/test';

test('défilement mobile sans clic jusqu’au dernier lot puis nouvelle recherche', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  const search = page.getByLabel('Chercher une recette');
  await search.fill('défilement');
  const cards = page.locator('a[href^="/recette/scroll-"]');
  await expect(cards).toHaveCount(20);
  for (const count of [40, 41]) {
    await cards.last().scrollIntoViewIfNeeded();
    await expect(cards).toHaveCount(count);
  }
  await search.fill('carottes');
  await expect(cards).toHaveCount(0);
  await search.fill('défilement');
  await expect(cards).toHaveCount(20);
});

test('la connexion accepte le commentaire injecté par Netlify avant hydratation', async ({ page }) => {
  await page.route('**/connexion', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/<meta charset="utf-8"\s*\/?>/i,
      '$&\n<!-- This site is hosted on Netlify. -->');
    await route.fulfill({ response, body });
  });
  await page.goto('/connexion');
  const previous = await page.evaluate(() => {
    const comment = Array.from(document.head.childNodes).find(n => n.nodeType === 8 &&
      n.textContent?.includes('This site is hosted on Netlify'));
    return comment?.previousSibling?.nodeName;
  });
  expect(previous).toBe('META');
});
