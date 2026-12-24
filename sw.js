/* ZAYRO CLIPS service worker.
   Rules that matter for a site that changes often:
   - pages, scripts, styles and data are network-first, so a returning visitor
     can never be pinned to an old copy of app.js or config.js;
   - images are cache-first (they never change under the same name);
   - the cache name carries a version, and activation deletes every other cache. */
const VERSION = "2026-12-24-v144-202612241140";
const CACHE = "zayro-clips-" + VERSION;
const CORE = [
  "./", "./index.html", "./videos.html", "./playlists.html", "./games.html", "./blog.html",
  "./community.html", "./socials.html", "./about.html", "./contact.html",
  "./styles.css", "./enhance.css", "./pages.css",
  "./config.js", "./lang/index.js", "./lang-pages.en.js", "./app.js",
  "./bot/loader.js", "./bot/bot.css", "./bot/kb.js", "./bot/engine.js", "./bot/bot.js",
  "./comments/comments.js", "./comments/comments.css",
  "./manifest.webmanifest", "./assets/1-logo.jpg", "./data/videos.json", "./data/posts-i18n.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(CORE.map((url) => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    /* Cairo Taxi (/cairo-taxi/) has its own service worker and its own caches,
       named ct4-*. The root scope covers that path, so deleting "every cache
       that is not mine" used to wipe the game's caches and leave it stuck on
       the loading screen. Never touch ct4-*. */
    await Promise.all(keys.filter((k) => k !== CACHE && !k.startsWith("ct4-")).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

/* The first visit is not under the worker yet, so the language files the page
   just fetched are in no cache and offline the site came back in English.
   app.js hands its language over once the worker is in control; cache that one
   language, never all eleven. */
self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type !== "cache-language") return;
  const lang = String(data.lang || "").toLowerCase();
  if (!/^[a-z]{2}$/.test(lang)) return;
  const urls = ["lang/core." + lang + ".js"];
  if (lang !== "en") urls.push("lang-pages." + lang + ".js");
  event.waitUntil(caches.open(CACHE).then((c) => Promise.all(urls.map((u) =>
    c.add(new Request(new URL(u, self.registration.scope).href)).catch(() => null)))));
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (/^\/rules(?:\.html)?\/?$/i.test(url.pathname)) {
    event.respondWith(new Response("Not found", {status: 404, headers: {"content-type": "text/plain; charset=utf-8"}}));
    return;
  }

  const isDoc = req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html");
  /* .enc هي بيانات المكتب المشفّرة — لازم network-first زي أي بيانات، وإلا المكتب يفضل يوري نسخة قديمة. */
  const isCode = /\.(js|css|json|webmanifest|enc)$/.test(url.pathname);

  if (isDoc || isCode) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req, { cache: "no-store" });
        if (fresh && fresh.ok) {
          const copy = fresh.clone();
          event.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}));
        }
        return fresh;
      } catch (err) {
        const hit = await caches.match(req);
        if (hit) return hit;
        // Asset revision parameters should not prevent an offline cache hit.
        // Only match known public shell files; never serve Home for Office or games.
        const variant = new URL(url);
        const onlyPublicVariant = [...variant.searchParams.keys()].every((k) => k === 'v' || (isDoc && k === 'lang'));
        if (onlyPublicVariant) {
          variant.search = '';
          let path = variant.pathname;
          if (isDoc && /^\/[a-z-]+$/.test(path)) path += '.html';
          const core = CORE.find((entry) => new URL(entry, self.registration.scope).pathname === path);
          if (core) {
            const fallback = await caches.match(new URL(core, self.registration.scope).href);
            if (fallback && !fallback.redirected) return fallback;
          } else if (isCode) {
            /* A file the page loaded by name with the build stamp (?v=...) and the
               worker cached without it: lang-pages.ar.js and lang/core.ar.js are
               fetched on demand, so they never reach CORE. Offline they must
               still answer. */
            const fallback = await caches.match(variant.href);
            if (fallback && !fallback.redirected) return fallback;
          }
        }
        throw err;
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) return cached;
    const fresh = await fetch(req);
    if (fresh && fresh.ok) {
      const copy = fresh.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
    }
    return fresh;
  })());
});
