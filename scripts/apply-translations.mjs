#!/usr/bin/env node
/* Applies the nine translation languages to the site.
   Input: a JSON file shaped { "de": { "metaTitleHome": "...", ... }, "ja": {...}, ... }
   It writes each key into the file that already owns it (lang-pages.<code>.js for
   page metadata and headings, lang.js for the shared hero/blog/games lines),
   rebuilds assets/i18n-pages.json, bakes the clip cards and bumps the cache keys.
   Run: node scripts/apply-translations.mjs path/to/file.json
*/
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const LANGS = ['es', 'pt', 'de', 'fr', 'it', 'ru', 'hi', 'id', 'ja'];
const KEYS = [
  'metaTitleHome', 'metaDescHome', 'heroA', 'heroB',
  'metaTitleVideos', 'metaDescVideos', 'videosTitleA', 'videosTitleB',
  'metaTitleGames', 'metaDescGames', 'gamesTitleA', 'gamesTitleB',
  'metaTitleBlog', 'metaDescBlog', 'blogTitleA', 'blogTitleB',
  'metaTitleAbout', 'metaDescAbout', 'aboutPageTitleA', 'aboutPageTitleB'
];

const input = process.argv[2];
if (!input) { console.error('Usage: node scripts/apply-translations.mjs <file.json>'); process.exit(2); }
const data = JSON.parse(readFileSync(input, 'utf8'));

const problems = [];
for (const lang of LANGS) {
  const set = data[lang];
  if (!set) { problems.push(`${lang}: missing`); continue; }
  for (const key of KEYS) {
    const value = set[key];
    if (typeof value !== 'string' || !value.trim()) problems.push(`${lang}.${key}: empty or not a string`);
  }
}
for (const lang of Object.keys(data)) if (!LANGS.includes(lang)) problems.push(`${lang}: not one of the nine languages`);
if (problems.length) {
  console.error('Refusing to apply:\n  ' + problems.join('\n  '));
  process.exit(1);
}

const jsString = (v) => JSON.stringify(v);

function patchObjectLine(file, lang, entries) {
  const path = root + file;
  if (!existsSync(path)) return 0;
  const lines = readFileSync(path, 'utf8').split('\n');
  let written = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let next = line;
    for (const [key, value] of Object.entries(entries)) {
      const quoted = new RegExp('"' + key + '":\\s*"(?:[^"\\\\]|\\\\.)*"');
      const bare = new RegExp('(^|[\\s{])' + key + ':\\s*"(?:[^"\\\\]|\\\\.)*"');
      if (quoted.test(next)) next = next.replace(quoted, '"' + key + '": ' + jsString(value));
      else if (bare.test(next)) next = next.replace(bare, (m, lead) => lead + key + ': ' + jsString(value));
      else continue;
      written++;
    }
    lines[i] = next;
  }
  if (written) writeFileSync(path, lines.join('\n'));
  return written;
}

const report = [];
for (const lang of LANGS) {
  const set = data[lang];
  const pageFile = `lang-pages.${lang}.js`;
  const pageEntries = {};
  const sharedEntries = {};
  for (const key of KEYS) {
    if (existsSync(root + pageFile) && new RegExp('(^|[\\s{])' + key + ':').test(readFileSync(root + pageFile, 'utf8'))) pageEntries[key] = set[key];
    else sharedEntries[key] = set[key];
  }
  const a = patchObjectLine(pageFile, lang, pageEntries);
  let b = 0;
  // shared lines live in lang.js, one object per language on its own line
  const langJs = root + 'lang.js';
  const lines = readFileSync(langJs, 'utf8').split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith(`window.ZAYRO_I18N.${lang}=`)) continue;
    let line = lines[i];
    for (const [key, value] of Object.entries(sharedEntries)) {
      const quoted = new RegExp('"' + key + '":\\s*"(?:[^"\\\\]|\\\\.)*"');
      if (quoted.test(line)) { line = line.replace(quoted, '"' + key + '": ' + jsString(value)); b++; }
    }
    lines[i] = line;
  }
  writeFileSync(langJs, lines.join('\n'));
  report.push(`${lang}: ${a} in ${pageFile}, ${b} in lang.js`);
}

execFileSync(process.execPath, ['scripts/build-page-languages.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['scripts/prerender-cards.mjs'], { cwd: root, stdio: 'inherit' });

const V = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
for (const file of ['index.html', 'videos.html', 'games.html', 'blog.html', 'about.html', 'playlists.html', 'community.html', 'socials.html', 'contact.html', 'privacy.html', 'terms.html', 'copyright.html']) {
  const path = root + file;
  if (!existsSync(path)) continue;
  const before = readFileSync(path, 'utf8');
  const after = before.replace(/\?v=\d{8,14}/g, '?v=' + V);
  if (after !== before) writeFileSync(path, after);
}

console.log(report.join('\n'));
console.log(`Applied ${LANGS.length} languages; cache key now ${V}`);
