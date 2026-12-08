/* Retired service worker.
   Earlier versions of RFC Live registered a caching service worker that kept serving old CSS/JS/images.
   This replacement deletes every cache, unregisters itself and reloads open tabs, then does nothing. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    try { for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
    try { await self.registration.unregister(); } catch (e) {}
    try { const cs = await self.clients.matchAll({ type: 'window' }); cs.forEach(c => c.navigate(c.url)); } catch (e) {}
  })());
});
// No fetch handler: every request goes straight to the network.
