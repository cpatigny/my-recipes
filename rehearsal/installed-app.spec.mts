import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { expect, test } from '@playwright/test';

test('expose le manifeste installable et affiche uniquement un écran générique hors ligne', async ({ page }) => {
  const manifest = await page.request.get('/manifest.webmanifest');
  expect(manifest.ok()).toBe(true);
  expect(await manifest.json()).toMatchObject({
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    icons: expect.arrayContaining([expect.objectContaining({ src: '/logo192.png', sizes: '192x192' })]),
  });
  const script = await page.request.get('/sw.js');
  expect(script.headers()['cache-control']).toContain('no-cache');
  await page.goto('/connexion');
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

  await page.context().setOffline(true);
  try {
    const response = await page.goto('/recette/carottes-roties-au-tahini');
    expect(response?.status()).toBe(503);
    await expect(page.getByRole('heading', { name: 'Carnet hors ligne' })).toBeVisible();
    await expect(page.getByText('Carottes rôties au tahini')).toHaveCount(0);
  } finally {
    await page.context().setOffline(false);
  }
});

test('remplace le worker Vite sur la même origine sans toucher au panier ou aux autres caches', async ({ page }) => {
  const newWorker = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
  const oldWorker = `
    self.addEventListener('install', event => {
      event.waitUntil((async () => {
        const cache = await caches.open('workbox-precache-v2-' + self.registration.scope);
        await cache.put('/legacy-shell', new Response('<h1>Ancien carnet fictif</h1>', {
          headers: { 'Content-Type': 'text/html' },
        }));
        await self.skipWaiting();
      })());
    });
    self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
    self.addEventListener('fetch', event => {
      if (event.request.mode === 'navigate') event.respondWith(caches.match('/legacy-shell'));
    });
  `;
  let migrated = false;
  const server = createServer((request, response) => {
    if (request.url === '/sw.js') {
      response.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-cache' })
        .end(migrated ? newWorker : oldWorker);
      return;
    }
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(
      migrated
        ? '<h1>Nouveau carnet fictif</h1>'
        : '<h1>Ancien carnet fictif</h1><script>navigator.serviceWorker.register("/sw.js")</script>',
    );
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Missing local test server address');
    const origin = `http://127.0.0.1:${address.port}`;
    await page.goto(origin);
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    const storedBasket = '[{"id":"ancienne-recette-fictive","servingsNb":2}]';
    await page.evaluate(async basket => {
      localStorage.setItem('shopping-list', basket);
      await caches.open('cache-independant');
    }, storedBasket);
    expect(await page.evaluate(() => caches.keys())).toContain(`workbox-precache-v2-${origin}/`);

    migrated = true;
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      await registration.update();
    });
    await expect.poll(() => page.evaluate(() => caches.keys())).toEqual(['cache-independant']);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Nouveau carnet fictif' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('shopping-list'))).toBe(storedBasket);
  } finally {
    server.closeAllConnections();
    await new Promise<void>(resolve => { server.close(() => resolve()); });
  }
});
