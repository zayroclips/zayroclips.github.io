/* Old preview-scoped worker: remove itself and its cache so the root worker owns the site. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith("zayro-clips-v3")).map(k => caches.delete(k)));
    await self.registration.unregister();
    await self.clients.claim();
  })());
});
