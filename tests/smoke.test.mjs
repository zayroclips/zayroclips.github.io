/* Smoke tests: the things that break a static site silently.
   Run with: npm test */
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const read = (f) => readFile(new URL(f, root), "utf8");

const PAGES = ["index.html", "videos.html", "playlists.html", "games.html", "blog.html", "community.html", "socials.html", "about.html", "contact.html", "privacy.html", "terms.html", "copyright.html"];

function loadDict(files) {
  const ctx = { window: {}, document: {}, console };
  vm.createContext(ctx);
  for (const f of files) vm.runInContext(f, ctx);
  return ctx.window.ZAYRO_I18N;
}

test("every page exists and links the runtime", async () => {
  for (const f of PAGES) {
    const html = await read(f);
    assert.match(html, /app\.js\?v=/, `${f} must load app.js`);
    assert.match(html, /id="mainNav"/, `${f} must have the main nav`);
    assert.match(html, /data-page="/, `${f} must declare its page id`);
  }
});

test("every page carries the full navigation", async () => {
  for (const f of PAGES) {
    const html = await read(f);
    for (const href of ["index.html", "videos.html", "games.html", "blog.html", "community.html", "socials.html", "about.html", "contact.html"]) {
      assert.ok(html.includes(`href="${href}"`), `${f} is missing a nav link to ${href}`);
    }
  }
});

test("every translation key used by a page exists in English", async () => {
  const dict = loadDict([await read("lang.js"), ...(await Promise.all(["en","ar","es","pt","de","hi","id","ja","fr","it","ru"].map((l) => read("lang-pages." + l + ".js"))))]);
  const en = dict.en;
  const used = new Set();
  for (const f of [...PAGES, "app.js"]) {
    const src = await read(f);
    for (const m of src.matchAll(/data-i18n(?:-ph|-label|-content)?="([A-Za-z0-9_.]+)"/g)) used.add(m[1]);
    for (const m of src.matchAll(/\bt\("([A-Za-z0-9_]+)"[,)]/g)) used.add(m[1]);
  }
  const missing = [...used].filter((k) => !(k in en));
  assert.deepEqual(missing, [], `missing English strings: ${missing.join(", ")}`);
});

test("the eleven languages are all registered", async () => {
  const dict = loadDict([await read("lang.js"), ...(await Promise.all(["en","ar","es","pt","de","hi","id","ja","fr","it","ru"].map((l) => read("lang-pages." + l + ".js"))))]);
  for (const lang of ["en", "ar", "es", "pt", "de", "hi", "id", "ja", "fr", "it", "ru"]) {
    assert.ok(dict[lang] && Object.keys(dict[lang]).length > 50, `${lang} dictionary is too small`);
  }
});

test("channel identity and real social links are configured", async () => {
  const cfg = await read("config.js");
  assert.match(cfg, /UCbkBJHqhKCcBPc6uUTTG1fA/);
  assert.match(cfg, /youtube\.com\/@zayroclips-w5o/);
  assert.match(cfg, /tiktok\.com\/@zayro.clips1/);
  assert.match(cfg, /instagram\.com\/zayroclips1/);
  assert.ok(!/YOUR_[A-Z_]+/.test(cfg), "no placeholder handles may ship");
});

test("the feed sync reads the RSS feed and writes data/videos.json", async () => {
  const s = await read("scripts/sync-youtube.mjs");
  assert.match(s, /youtube\.com\/feeds\/videos\.xml/);
  assert.match(s, /data\/videos\.json/);
  const wf = await read("build/sync-youtube.workflow.yml");
  assert.match(wf, /cron: '17 \*\/6 \* \* \*'/);
  assert.match(wf, /git push/);
});

test("the content files parse and hold the real content", async () => {
  const videos = JSON.parse(await read("data/videos.json"));
  assert.ok(Array.isArray(videos.videos));
  const dict = loadDict([await read("config.js")]);
  const cfg = dict ? null : null;
  const ctx = { window: {}, document: {}, console };
  vm.createContext(ctx);
  vm.runInContext(await read("config.js"), ctx);
  vm.runInContext(await read("data/posts-i18n.js"), ctx);
  const posts = ctx.window.ZAYRO_CONFIG.posts;
  assert.ok(posts.length >= 4, "the blog keeps its articles");
  for (const p of posts) {
    for (const lang of ["ar", "en", "es", "pt", "de", "fr", "hi", "id", "it", "ja", "ru"]) {
      assert.ok(p.body[lang] && p.body[lang].length, `article "${p.tag}" is missing its ${lang} body`);
      assert.ok(p.title[lang], `article "${p.tag}" is missing its ${lang} title`);
    }
  }
});

test("the service worker never serves stale code first", async () => {
  const sw = await read("sw.js");
  assert.match(sw, /const VERSION = "\d{4}-\d{2}-\d{2}-v\d+-\d+"/);
  assert.match(sw, /isDoc \|\| isCode/);
  assert.match(sw, /caches\.delete/);
});

test("the sitemap lists every page", async () => {
  const map = await read("sitemap.xml");
  /* The site lives on pages.dev now and Cloudflare serves the extensionless
     URL, so the sitemap lists those, not the .html paths on the old host. */
  const SITE = "https://zayroclips.pages.dev/";
  const urlPath = (f) => (f === "index.html" ? "" : String(f).replace(/\.html$/, ""));
  for (const f of PAGES) {
    const loc = SITE + urlPath(f);
    assert.ok(map.includes(loc), `sitemap is missing ${loc}`);
  }
});
