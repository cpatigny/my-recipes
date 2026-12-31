import { expect, test } from './local-network';

test('revient à la catégorie après avoir suivi un lien, et à l’accueil après un accès direct', async ({
  page,
}) => {
  const categoryPath = '/categorie/plats';
  const recipePath = '/recette/salade-de-tomates';
  const recipeLink = page.getByRole('link', { name: 'Salade de tomates' });
  const recipeHeading = page.getByRole('heading', {
    name: 'Salade de tomates',
  });
  const back = page.getByRole('button', { name: 'Retour', exact: true });

  await page.goto(categoryPath);
  await recipeLink.click();
  await expect(page).toHaveURL(recipePath);
  await expect(recipeHeading).toBeVisible();
  await back.click();
  await expect(page).toHaveURL(categoryPath);
  await expect(recipeLink).toBeVisible();

  await page.goto(recipePath);
  await expect(recipeHeading).toBeVisible();
  await back.click();
  await expect(page).toHaveURL('/');
  await expect(recipeLink).toBeVisible();
});

test('protège la route admin accentuée et la retrouve après connexion et rechargement', async ({
  page,
}) => {
  const unitsPath = '/unit%C3%A9s';
  await page.goto(unitsPath);
  await expect(page).toHaveURL('/');
  await expect(
    page.getByRole('textbox', { name: 'Chercher une recette' }),
  ).toBeVisible();

  await page.goto('/admin');
  await page.getByLabel('Email').fill('admin@example.com');
  await page.getByLabel('Mot de passe').fill('password');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL('/');

  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Unités', exact: true })
    .click();
  await expect(page).toHaveURL(unitsPath);
  await page.reload();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Unités', exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(unitsPath);
});

test('redirige une URL inconnue vers la page 404', async ({ page }) => {
  await page.goto('/page-inconnue');
  await expect(page).toHaveURL('/404');
  await expect(page.getByText("La page recherchée n'existe pas")).toBeVisible();
  await page.getByRole('link', { name: "Page d'accueil" }).click();
  await expect(page).toHaveURL('/');
});
