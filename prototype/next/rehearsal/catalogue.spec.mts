import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { accounts, previewPassword } from './accounts.mjs';

async function submitLogin(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe').fill(previewPassword);
  await page.getByRole('button', { name: 'Se connecter' }).click();
}

test('un admin ajoute une recette avec photo, remplace sa photo puis supprime la fiche', async ({ page }) => {
  const suffix = randomUUID().slice(0, 8);
  const title = `Recette essai ${suffix}`;
  const slug = `recette-essai-${suffix}`;
  const original = await readFile(new URL('../public/images/carottes-roties.webp', import.meta.url));
  const photo = await sharp(original).resize({ width: 92 }).png().toBuffer();
  const replacement = await sharp(original).resize({ width: 142 }).png().toBuffer();
  const [admin] = accounts;
  await submitLogin(page, admin.email);
  await expect(page).toHaveURL('/admin');
  await page.getByRole('link', { name: 'Ajouter une recette' }).click();
  await expect(page).toHaveURL('/ajouter');
  const progress = page.getByRole('list', { name: 'Étapes de la recette' });
  const information = progress.getByRole('button', { name: 'Informations' });
  const ingredients = progress.getByRole('button', { name: 'Ingrédients' });
  await expect(information).toHaveAttribute('aria-current', 'step');
  await expect(ingredients).toBeDisabled();
  await page.getByLabel('Titre').fill(title);
  const photoInput = page.getByLabel('Photo (1 Mo maximum)');
  await photoInput.setInputFiles({ name: 'photo-fictive.png', mimeType: 'image/png', buffer: photo });
  const next = page.getByRole('button', { name: 'Suivant' });
  await expect(next).toHaveCSS('margin-left', /^(?!0px$)\d/);
  await next.click();
  await expect(ingredients).toHaveAttribute('aria-current', 'step');
  await information.click();
  await expect(page.getByLabel('Titre')).toHaveValue(title);
  await ingredients.click();
  await page.getByLabel('Nombre de portions').fill('2');
  await page.getByLabel('Unité des portions').fill('personnes');
  await page.getByRole('button', { name: 'Ajouter un ingrédient' }).click();
  await page.getByLabel('Nom de l’ingrédient').selectOption({ label: 'carotte' });
  await page.getByLabel('Quantité').fill('3');
  await next.click();
  await page.getByRole('button', { name: 'Ajouter une étape' }).click();
  await page.getByLabel('Instructions').fill('Couper les **carottes**.');
  await next.click();
  await expect(page.getByRole('img', { name: 'Aperçu de la photo' })).toHaveJSProperty('naturalWidth', 92);
  await page.getByRole('button', { name: 'Enregistrer la recette' }).click();
  await expect(page).toHaveURL(`/recette/${slug}`);
  await expect(page.locator('article img')).toHaveJSProperty('naturalWidth', 92);
  await expect(page.locator('.recipe-details ol strong')).toHaveText('carottes');

  await page.getByRole('link', { name: 'Modifier la recette' }).click();
  await expect(page.getByLabel('Titre')).toHaveValue(title);
  await photoInput.setInputFiles({ name: 'remplacement-fictif.png', mimeType: 'image/png', buffer: replacement });
  await next.click();
  await next.click();
  await next.click();
  await page.getByRole('button', { name: 'Enregistrer la recette' }).click();
  await expect(page).toHaveURL(`/recette/${slug}`);
  await expect(page.locator('article img')).toHaveJSProperty('naturalWidth', 142);

  await page.getByRole('button', { name: 'Supprimer la recette' }).click();
  await page.getByRole('button', { name: 'Confirmer la suppression' }).click();
  await expect(page).toHaveURL('/');
  expect((await page.request.get(`/recette/${slug}`)).status()).toBe(404);
  expect((await page.request.get(`/recette/${slug}/photo`)).status()).toBe(404);
});

test('un admin gère les catégories depuis le menu mobile', async ({ page }) => {
  const name = `Catégorie essai ${randomUUID().slice(0, 8)}`;
  const updatedName = `${name} modifiée`;
  await page.setViewportSize({ width: 375, height: 812 });
  await submitLogin(page, accounts[0].email);
  await expect(page).toHaveURL('/admin');
  await page.getByLabel('Menu d’administration').click();
  await page.getByRole('link', { name: 'Catégories' }).click();
  await expect(page).toHaveURL('/categories');
  const add = page.getByRole('region', { name: 'Ajouter une catégorie' });
  await add.getByLabel('Nom', { exact: true }).fill(name);
  await add.getByRole('button', { name: 'Ajouter', exact: true }).click();
  await expect(add.getByRole('status')).toHaveText('Enregistré.');
  await page.getByRole('searchbox', { name: 'Rechercher' }).fill(name);
  const entry = page.getByRole('listitem').filter({ hasText: name });
  await entry.getByText(name, { exact: true }).click();
  await entry.getByLabel('Nom', { exact: true }).fill(updatedName);
  await entry.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(entry.getByText(updatedName, { exact: true })).toBeVisible();
  await entry.getByRole('button', { name: `Supprimer ${updatedName}` }).click();
  await entry.getByRole('button', { name: 'Confirmer la suppression' }).click();
  await expect(entry).toHaveCount(0);
});

test('un lecteur retrouve un ancien panier et est bloqué sur les écrans d’administration', async ({ page }) => {
  const [, reader, outsider] = accounts;
  await submitLogin(page, reader.email);
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', { name: 'Ajouter une recette' })).toHaveCount(0);
  const card = page.getByRole('link', { name: 'Voir la recette Carottes rôties au tahini' });
  await expect(page.getByRole('heading', { name: 'My recipes', exact: true })).toBeVisible();
  await expect(card).toHaveCSS('height', '350px');
  await page.setViewportSize({ width: 393, height: 851 });
  await expect(page.locator('.site-header')).toBeHidden();
  await expect(page.getByRole('link', { name: 'My recipes', exact: true })).toBeVisible();
  const menu = page.getByLabel('Menu du carnet');
  await menu.click();
  await expect(page.getByRole('link', { name: 'Mon compte' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Catégories', exact: true })).toHaveCount(0);
  await menu.click();
  await expect(card).toHaveCSS('height', '250px');
  await page.getByRole('button', { name: 'Vue compacte' }).click();
  await expect(card).toHaveCSS('height', '120px');
  await page.getByRole('button', { name: 'Vue compacte' }).click();
  await page.getByLabel('Chercher une recette').fill('carottes');
  await expect(page.getByRole('link', { name: 'Voir la recette Bouillon minute' })).toHaveCount(0);
  await card.click();
  await expect(page.locator('.site-header')).toBeHidden();
  await expect(page.locator('article img')).toHaveJSProperty('complete', true);
  await expect.poll(() => page.locator('article img').evaluate(image => (image as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await expect(page.getByRole('link', { name: 'Modifier la recette' })).toHaveCount(0);
  const frame = page.locator('.recipe-photo-frame');
  await expect(frame).toHaveCSS('aspect-ratio', '1 / 1');
  await page.getByRole('checkbox', { name: '200 g de carottes en bâtonnets' }).check();
  await page.getByRole('button', { name: 'Ouvrir la liste des ingrédients' }).click();
  const ingredients = page.getByRole('dialog', { name: 'Liste des ingrédients' });
  await expect(ingredients.getByRole('checkbox', { name: '200 g de carottes en bâtonnets' })).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(ingredients).toBeHidden();

  await page.goto('/');
  await page.getByRole('button', { name: 'Ouvrir la liste de courses' }).click();
  const shopping = page.getByRole('dialog', { name: 'Liste de courses' });
  await expect(shopping.getByText('Ta liste de courses est vide.')).toBeVisible();
  await shopping.getByRole('button', { name: 'Fermer la liste de courses' }).click();
  await expect(shopping).toBeHidden();

  await page.evaluate(() => localStorage.setItem('shopping-list', '[{"id":"demo-carottes","servingsNb":null}]'));
  await page.goto('/courses');
  await page.reload();
  await expect(page.getByRole('link', { name: 'Carottes rôties au tahini' })).toBeVisible();
  await page.getByRole('button', { name: 'Ingrédients', exact: true }).click();
  const shoppingCarrots = page.getByRole('checkbox', { name: '200 g de carottes en bâtonnets' });
  await shoppingCarrots.check();
  await page.getByRole('button', { name: 'Recettes', exact: true }).click();
  await expect(shoppingCarrots).toHaveCount(0);
  await page.getByRole('button', { name: 'Ingrédients', exact: true }).click();
  await expect(shoppingCarrots).toBeChecked();

  for (const route of ['/admin', '/ajouter', '/modifier/carottes-roties-au-tahini', '/unit%C3%A9s']) {
    await page.goto(route);
    await expect(page).toHaveURL('/compte');
    await expect(page.getByText('Lecture seule')).toBeVisible();
  }
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL('/connexion');
  expect((await page.request.get('/recette/carottes-roties-au-tahini/photo')).status()).toBe(401);
  await submitLogin(page, outsider.email);
  await expect(page.getByText('Connexion impossible avec ces identifiants.', { exact: true })).toBeVisible();
});
