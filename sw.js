<<<<<<< HEAD
const CACHE = "zayro-clips-2026-12-06-key2";
=======
const CACHE = "zayro-clips-2026-12-06-key2";
>>>>>>> 295e8c1 (RTL phones: move the vertical section index off the Arabic hero copy)
const CORE = ["./","./index.html","./styles.css","./config.js","./script.js","./enhance.js","./enhance.css","./manifest.webmanifest","./lang.js"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isDoc = req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html") || /\.(html)$/.test(url.pathname);
  if (isDoc) {
    // network first: a returning visitor must never be stuck on an old page
    event.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then(hit => hit || caches.match("./index.html"))));
    return;
  }
  event.respondWith(caches.match(req).then(cached => {
    const fresh = fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => cached);
    return cached || fresh;
  }));
});
