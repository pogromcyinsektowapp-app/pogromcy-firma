// Powiadomienia na telefon (Web Push), dołączane do service workera aplikacji (vite.config.ts, workbox.importScripts).
// Pokazuje powiadomienie także przy zamkniętej aplikacji; dotknięcie otwiera właściwy ekran (zlecenie, czat).

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Pogromcy Insektów', {
      body: data.body || '',
      tag: data.tag || undefined,
      // Kolejne powiadomienie z tym samym znacznikiem (np. ten sam czat) też dzwoni, a nie tylko podmienia poprzednie.
      renotify: Boolean(data.tag),
      timestamp: Date.now(),
      lang: 'pl',
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
      data: { url: typeof data.url === 'string' && data.url.startsWith('#/') ? data.url : '#/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const hash = (event.notification.data && event.notification.data.url) || '#/';
  const target = new URL(self.registration.scope);
  target.hash = hash.slice(1);
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) {
        if (!client.url.startsWith(self.registration.scope)) continue;
        await client.focus();
        client.postMessage({ type: 'pf-open', url: hash });
        return;
      }
      await self.clients.openWindow(target.href);
    })(),
  );
});
