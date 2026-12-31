import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import emulatorConfig from '../../firebase.emulators.json' with { type: 'json' };
import demo from '../../firebase/demo.json' with { type: 'json' };
import { expect, test } from './local-network';

const saladPath = '/recette/salade-de-tomates';
const pastaPath = '/recette/pates-a-la-tomate';

test.describe('sur mobile', () => {
  test.use({
    viewport: { width: 393, height: 851 },
    isMobile: true,
    hasTouch: true,
  });

  test('retrouve une recette et ajuste les portions depuis les ingrédients', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('link', { name: 'Pâtes à la tomate' }),
    ).toBeVisible();
    await page
      .getByRole('textbox', { name: 'Chercher une recette' })
      .fill('salade');
    await expect(
      page.getByRole('link', { name: 'Pâtes à la tomate' }),
    ).toHaveCount(0);
    await page.getByRole('link', { name: 'Salade de tomates' }).click();

    await expect(page).toHaveURL(saladPath);
    await expect(
      page.getByRole('heading', { name: 'Salade de tomates' }),
    ).toBeVisible();
    await expect(
      page.getByText('Couper les tomates et assaisonner.'),
    ).toBeVisible();

    await page
      .getByRole('button', { name: 'Augmenter le nombre de portions' })
      .click();
    await page
      .getByRole('button', { name: 'Augmenter le nombre de portions' })
      .click();
    await expect(
      page.getByRole('listitem').filter({ hasText: /6\s+tomates/ }),
    ).toBeVisible();

    await page
      .getByRole('button', { name: 'Ouvrir la liste des ingrédients' })
      .click();
    const overlayTitle = page.getByRole('heading', {
      name: 'Liste des ingrédients',
    });
    await expect(overlayTitle).toBeVisible();
    await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
    await page
      .getByRole('button', { name: 'Fermer la liste des ingrédients' })
      .click();
    await expect(overlayTitle).toBeHidden();
    await expect(page.locator('body')).toHaveCSS('overflow', 'visible');
  });
});

test('garde la liste de courses au rechargement et regroupe les ingrédients', async ({
  page,
}) => {
  await page.goto(saladPath);
  await page
    .getByRole('button', { name: 'Ajouter à liste de courses' })
    .click();
  await expect(
    page.getByRole('button', { name: 'Retirer de liste de courses' }),
  ).toBeVisible();

  await page.goto(pastaPath);
  await page
    .getByRole('button', { name: 'Ajouter à liste de courses' })
    .click();
  await expect(
    page.getByRole('button', { name: 'Retirer de liste de courses' }),
  ).toBeVisible();

  await page.goto('/');
  await page.reload();
  await page
    .getByRole('button', { name: 'Ouvrir la liste de courses' })
    .click();
  const recipes = page.getByRole('tabpanel', { name: 'Recettes' });
  await expect(
    recipes.getByRole('link', { name: 'Salade de tomates' }),
  ).toBeVisible();
  await expect(
    recipes.getByRole('link', { name: 'Pâtes à la tomate' }),
  ).toBeVisible();

  await page.getByRole('tab', { name: 'Ingrédients' }).click();
  const ingredients = page.getByRole('tabpanel', { name: 'Ingrédients' });
  await expect(
    ingredients.getByRole('listitem').filter({ hasText: /7\s+tomates/ }),
  ).toBeVisible();

  await page.getByRole('tab', { name: 'Recettes' }).click();
  await recipes
    .getByRole('button', {
      name: 'Retirer Salade de tomates de la liste de courses',
    })
    .click();
  await expect(
    recipes.getByRole('link', { name: 'Salade de tomates' }),
  ).toHaveCount(0);
  await page.getByRole('tab', { name: 'Ingrédients' }).click();
  await expect(
    ingredients.getByRole('listitem').filter({ hasText: /4\s+tomates/ }),
  ).toBeVisible();
});

test('un visiteur peut lire une recette et les écritures sont refusées', async ({
  page,
  request,
}) => {
  await page.goto(saladPath);
  await expect(
    page.getByRole('heading', { name: 'Salade de tomates' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Modifier la recette' }),
  ).toHaveCount(0);
  await page.goto('/modifier/salade-de-tomates');
  await expect(page).toHaveURL('/');
  await expect(
    page.getByRole('textbox', { name: 'Chercher une recette' }),
  ).toBeVisible();

  const { host, port } = emulatorConfig.emulators.database;
  const update = await request.put(
    `http://${host}:${port}/recipes/demo-tomato-salad/title.json?ns=${demo.databaseNamespace}`,
    { data: JSON.stringify('Modification anonyme') },
  );
  expect(update.status()).toBe(401);
});

test('un admin crée une recette, remplace sa photo puis supprime la recette', async ({
  page,
}) => {
  const id = randomUUID();
  const title = `Recette e2e ${id}`;
  const updatedTitle = `Recette modifiée ${id}`;
  const updatedPath = `/recette/recette-modifiee-${id}`;
  const initialImage = `recette-${id}.png`;
  const replacementImage = `recette-${id}-modifiee.png`;
  const initialBuffer = await readFile(
    new URL('../../public/logo192.png', import.meta.url),
  );
  const replacementBuffer = await readFile(
    new URL('../../public/logo512.png', import.meta.url),
  );

  await page.goto('/login');
  await page.getByLabel('Email').fill('admin@example.com');
  await page.getByLabel('Mot de passe').fill('password');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL('/');

  await page.goto('/ajouter');
  await page.getByLabel('Titre').fill(title);
  const imageField = page.getByLabel('Sélectionner une image pour la recette');
  await imageField.setInputFiles({
    name: initialImage,
    mimeType: 'image/png',
    buffer: initialBuffer,
  });
  const next = page.getByRole('button', { name: 'Suivant' });
  await next.click();
  await page.getByLabel('XX', { exact: true }).fill('2');
  await page.getByLabel('Personnes, tartes, bols...').fill('personnes');
  await page.getByLabel('Quantité').fill('3');
  await page
    .getByRole('combobox', { name: 'Sélectionner un ingrédient' })
    .fill('tomate');
  await page.getByRole('option', { name: 'tomate', exact: true }).click();
  await page.getByRole('button', { name: 'Ajouter ingrédient' }).click();
  await next.click();
  await page.getByLabel('Étape', { exact: true }).fill('Couper les tomates.');
  await page.getByRole('button', { name: 'Ajouter une étape' }).click();
  await next.click();
  await page.getByRole('button', { name: 'Créer la recette' }).click();

  await expect(
    page.getByRole('heading', { name: title, exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Couper les tomates.')).toBeVisible();
  await expect(
    page.getByRole('img', { name: title, exact: true }),
  ).toHaveJSProperty('naturalWidth', 192);
  await page.getByRole('link', { name: 'Modifier la recette' }).click();
  const titleField = page.getByLabel('Titre');
  await expect(titleField).toHaveValue(title);
  await titleField.fill(updatedTitle);
  await imageField.setInputFiles({
    name: replacementImage,
    mimeType: 'image/png',
    buffer: replacementBuffer,
  });
  await next.click();
  await next.click();
  await next.click();
  await expect(
    page.getByRole('heading', { name: updatedTitle, exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Modifier la recette' }).click();

  await expect(page).toHaveURL(updatedPath);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: updatedTitle, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('img', { name: updatedTitle, exact: true }),
  ).toHaveJSProperty('naturalWidth', 512);

  page.once('dialog', dialog => dialog.accept('oui'));
  await page.getByRole('button', { name: 'Supprimer la recette' }).click();
  await expect(page).toHaveURL('/');
  await page.goto(updatedPath);
  await expect(page).toHaveURL('/404');
});
