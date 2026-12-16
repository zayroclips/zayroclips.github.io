#!/usr/bin/env node
/* The edge only rewrites a page for the nine non-English languages: an English
   visitor, a crawler and a link preview all read the markup as it ships. So the
   English text baked into the HTML has to be the same English the page shows
   once the scripts run, or the tab title and the headline disagree with
   themselves depending on who is reading. This guards the page heads: the
   title tag and the text inside the h1 and the page lead. */
import vm from 'node:vm';
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const c = vm.createContext({window:{}});
vm.runInContext(readFileSync(root+'lang.js','utf8'), c);
for (const code of ['en','ar','es','pt','de','hi','id','ja','fr','it','ru']) vm.runInContext(readFileSync(root+'lang-pages.'+code+'.js','utf8'), c);
const en = c.window.ZAYRO_I18N.en;
const OPEN = new Set();
/* One page, one title. The edge hands the nine non-English languages the short
   metaTitle for every page, so the English markup carries the same one instead
   of a longer variant that splits the page's signal. */
const TITLE = {index:'Home',videos:'Videos',playlists:'Playlists',games:'Games',blog:'Blog',community:'Community',socials:'Socials',about:'About',contact:'Contact',privacy:'Privacy',terms:'Terms',copyright:'Copyright'};
const plain = (s) => s.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
const problems = [];
for (const file of readdirSync(root).filter(f => f.endsWith('.html')).sort()) {
  const html = readFileSync(root+file,'utf8');
  const base = file.replace(/\.html$/,'');
  if (TITLE[base]) {
    const want = en['metaTitle'+TITLE[base]];
    const got = plain((html.match(/<title>([\s\S]*?)<\/title>/) || [,''])[1]);
    if (want && got !== plain(want)) problems.push(`${file}: <title> is "${got}" but every other language gets "${want}"`);
  }
  for (const m of html.matchAll(/<(h1|p)\b([^>]*class="[^"]*\bpage-lead\b[^"]*"[^>]*)>([\s\S]*?)<\/\1>/g)) {
    const key = (m[2].match(/data-i18n="([^"]+)"/) || [])[1];
    if (!key || typeof en[key] !== 'string') continue;
    const got = plain(m[3]);
    if (got !== plain(en[key]) && !OPEN.has(`${file}:${key}`)) problems.push(`${file}: ${key} reads "${got}" but the English page shows "${en[key]}"`);
  }
  for (const m of html.matchAll(/<h1\b([^>]*)>([\s\S]*?)<\/h1>/g)) {
    const key = (m[1].match(/data-i18n="([^"]+)"/) || [])[1];
    if (!key || typeof en[key] !== 'string') continue;
    const got = plain(m[2]);
    if (got !== plain(en[key])) problems.push(`${file}: ${key} in the h1 reads "${got}" but the English page shows "${en[key]}"`);
  }
}
/* Two pages can share one string, and the edge then reads the copy named
   <key>Shared. Two copies drift apart: one page keeps the old sentence after
   the other is fixed. One string, one copy. */
for (const [lang, table] of Object.entries(c.window.ZAYRO_I18N)) {
  for (const key of Object.keys(table)) {
    if (!key.endsWith('Shared')) continue;
    const base = key.slice(0, -6);
    if (base in table && table[base] !== table[key]) problems.push(`${lang}: ${key} and ${base} say different things`);
  }
}
if (problems.length) { for (const p of problems) console.error('page head: ' + p); process.exit(1); }
console.log('page heads: markup matches the English text');
