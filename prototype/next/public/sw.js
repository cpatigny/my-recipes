/* Keep the Vite worker URL so an installed copy receives this update. */
self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const previousCache = `workbox-precache-v2-${self.registration.scope}`;
    await caches.delete(previousCache).catch(() => false);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate') return;

  event.respondWith(fetch(event.request).catch(() => new Response(`<!doctype html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Carnet hors ligne</title></head>
<body>
  <main>
    <h1>Carnet hors ligne</h1>
    <p>Reconnecte-toi à Internet pour ouvrir tes recettes.</p>
    <a href="/">Réessayer</a>
  </main>
</body>
</html>`, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  })));
});
