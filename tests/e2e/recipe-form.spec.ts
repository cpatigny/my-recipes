import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, test } from './local-network';

async function openRecipeForm(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email').fill('admin@example.com');
  await page.getByLabel('Mot de passe').fill('password');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL('/');
  await page.goto('/ajouter');
}

async function selectIngredient(page: Page, name: string) {
  await page
    .getByRole('combobox', { name: 'Sélectionner un ingrédient' })
    .fill(name);
  await page.getByRole('option', { name, exact: true }).click();
}

async function addPreparationStep(page: Page, text: string) {
  await page.getByLabel('Étape', { exact: true }).fill(text);
  await page.getByRole('button', { name: 'Ajouter une étape' }).click();
}

test('valide le slug, les ingrédients et la préparation et conserve la saisie au retour', async ({
  page,
}) => {
  await openRecipeForm(page);
  const next = page.getByRole('button', { name: 'Suivant' });
  const title = page.getByLabel('Titre', { exact: true });
  const slug = page.getByLabel('Slug', { exact: true });
  await title.fill('Salade d’été');
  await expect(slug).toHaveValue('salade-d-ete');
  await slug.fill('Adresse invalide');
  await next.click();
  await expect(page.getByText('Slug invalide')).toBeVisible();
  await slug.fill('salade-de-test');
  await page.getByLabel('Temps de cuisson (en minutes)').fill('15');
  await next.click();

  await page.getByLabel('XX', { exact: true }).fill('3');
  await page.getByLabel('Personnes, tartes, bols...').fill('personnes');
  await next.click();
  await expect(
    page.getByText('Veuillez ajouter au moins 1 ingrédient'),
  ).toBeVisible();

  const addIngredient = page.getByRole('button', {
    name: 'Ajouter ingrédient',
  });
  await addIngredient.click();
  await expect(
    page.getByText("Veuillez sélectionner le nom de l'ingrédient"),
  ).toBeVisible();
  await selectIngredient(page, 'tomate');
  await page
    .getByRole('combobox', { name: 'Sélectionner une unité' })
    .fill('gramme');
  await page.getByRole('option', { name: 'gramme (g)', exact: true }).click();
  await addIngredient.click();
  await expect(
    page.getByText('La quantité doit être indiquée si une unité est fournie'),
  ).toBeVisible();
  await page.getByLabel('Quantité').fill('250');
  await addIngredient.click();
  await next.click();

  await next.click();
  await expect(
    page.getByText('Veuillez ajouter au moins une étape'),
  ).toBeVisible();
  await addPreparationStep(page, 'Laver les tomates.');
  await page.getByRole('button', { name: 'Précédent' }).click();
  await expect(page.getByLabel('XX', { exact: true })).toHaveValue('3');
  await expect(
    page.locator('li').filter({ hasText: /250\s+g\s+tomates/ }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Précédent' }).click();
  await expect(title).toHaveValue('Salade d’été');
  await expect(slug).toHaveValue('salade-de-test');
  await expect(page.getByLabel('Temps de cuisson (en minutes)')).toHaveValue(
    '15',
  );
  await next.click();
  await next.click();
  await expect(
    page.getByText('Laver les tomates.', { exact: true }),
  ).toBeVisible();
});

test('enregistre les groupes et l’ordre des étapes choisi au clavier', async ({
  page,
}) => {
  await openRecipeForm(page);
  const id = randomUUID();
  const title = `Recette groupée ${id}`;
  const next = page.getByRole('button', { name: 'Suivant' });
  await page.getByLabel('Titre').fill(title);
  await page
    .getByLabel('Choisissez une catégorie')
    .selectOption({ label: 'Plats' });
  await next.click();
  await page.getByLabel('XX', { exact: true }).fill('2');
  await page.getByLabel('Personnes, tartes, bols...').fill('personnes');

  const addIngredient = page.getByRole('button', {
    name: 'Ajouter ingrédient',
  });
  await page.getByLabel('Quantité').fill('2');
  await selectIngredient(page, 'tomate');
  await addIngredient.click();
  await selectIngredient(page, 'pâte');
  await addIngredient.click();

  await page
    .getByRole('button', { name: 'Créer un groupe', exact: true })
    .click();
  const groupDialog = page.getByRole('dialog', { name: 'Créer un groupe' });
  await groupDialog.getByLabel('Nom du groupe').fill('Pour la sauce');
  await groupDialog.getByRole('button', { name: 'Créer', exact: true }).click();
  await expect(
    groupDialog.getByText('Choisissez au moins 1 ingrédient'),
  ).toBeVisible();
  await groupDialog.getByRole('checkbox', { name: '2 tomates' }).check();
  await groupDialog.getByRole('button', { name: 'Créer', exact: true }).click();
  await expect(groupDialog).toBeHidden();
  await next.click();

  await addPreparationStep(page, 'Couper les tomates.');
  await addPreparationStep(page, 'Assaisonner.');
  const moveStep = page.getByRole('button', {
    name: 'Déplacer l’étape : Assaisonner.',
  });
  await moveStep.focus();
  await page.keyboard.press('Space');
  await expect(moveStep).toHaveAttribute('aria-pressed', 'true');
  const dragAnnouncement = page
    .getByRole('status')
    .and(page.locator('[aria-live="assertive"]'));
  const dragPosition = /item (\S+) was moved over droppable area (\S+)\./;
  await expect(dragAnnouncement).toHaveText(dragPosition);
  await page.keyboard.press('ArrowUp');
  await expect
    .poll(async () => {
      const position = (await dragAnnouncement.textContent())?.match(
        dragPosition,
      );
      return !!position && position[1] !== position[2];
    })
    .toBe(true);
  await page.keyboard.press('Space');
  await next.click();

  await expect(page.getByRole('heading', { name: 'Aperçu' })).toBeVisible();
  await expect(
    page.getByText('Pour la sauce :', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/^(Assaisonner\.|Couper les tomates\.)$/),
  ).toHaveText(['Assaisonner.', 'Couper les tomates.']);
  await page.getByRole('button', { name: 'Créer la recette' }).click();
  await expect(page).toHaveURL(`/recette/recette-groupee-${id}`);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: title, exact: true }),
  ).toBeVisible();
  const groupIngredients = page
    .getByText('Pour la sauce :', { exact: true })
    .locator('xpath=following-sibling::ul[1]');
  await expect(
    groupIngredients.getByRole('listitem').filter({ hasText: /2\s+tomates/ }),
  ).toBeVisible();
  await expect(
    groupIngredients.getByRole('checkbox', { name: 'pâte', exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('listitem').filter({ hasText: /^pâte\s*$/ }),
  ).toBeVisible();
  await expect(
    page.getByText(/^(Assaisonner\.|Couper les tomates\.)$/),
  ).toHaveText(['Assaisonner.', 'Couper les tomates.']);
});

test('refuse une photo trop lourde sans quitter l’aperçu ni téléverser le fichier', async ({
  page,
}) => {
  await openRecipeForm(page);
  const uploads: string[] = [];
  page.on('request', request => {
    if (request.method() === 'POST' && request.url().includes('/v0/b/')) {
      uploads.push(request.url());
    }
  });
  const next = page.getByRole('button', { name: 'Suivant' });
  await page.getByLabel('Titre').fill('Recette avec une photo trop lourde');
  const image = await readFile(
    new URL('../../public/logo192.png', import.meta.url),
  );
  await page
    .getByLabel('Sélectionner une image pour la recette')
    .setInputFiles({
      name: 'photo-trop-lourde.png',
      mimeType: 'image/png',
      buffer: Buffer.concat([image, Buffer.alloc(1024 * 1024)]),
    });
  await next.click();
  await page.getByLabel('XX', { exact: true }).fill('2');
  await page.getByLabel('Personnes, tartes, bols...').fill('personnes');
  await selectIngredient(page, 'tomate');
  await page.getByRole('button', { name: 'Ajouter ingrédient' }).click();
  await next.click();
  await addPreparationStep(page, 'Laver les tomates.');
  await next.click();

  await page.getByRole('button', { name: 'Créer la recette' }).click();
  await expect(
    page.getByText("L'image ne doit pas dépasser 1mo"),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Aperçu' })).toBeVisible();
  await expect(page).toHaveURL('/ajouter');
  expect(uploads).toEqual([]);
});
