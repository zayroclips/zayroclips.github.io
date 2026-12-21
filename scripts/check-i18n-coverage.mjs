#!/usr/bin/env node
/* Every string a language does not carry falls back to English on the page, and
   nothing said so: nine languages showed "LEAVE A COMMENT" in English for weeks.
   This fails the build when English has a key a language is missing, unless the
   key is optional by design or the gap is written down in
   scripts/i18n-known-gaps.json. Fill a gap and delete its entry; a new gap with
   no entry stops the publish. */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const dict = JSON.parse(read('assets/i18n-pages.json'));
const known = JSON.parse(read('scripts/i18n-known-gaps.json'));
const english = dict.en || {};
const languages = ['ar', 'de', 'es', 'fr', 'hi', 'id', 'it', 'ja', 'pt', 'ru'];

/* Keys a language only needs when it inflects that label. viewsLabelOne is the
   singular override: a language with one word for one view and many views keeps
   viewsLabel and never reads it (app.js viewsWord falls back to viewsLabel, not
   to English). So a missing viewsLabelOne is only a gap where the language
   really inflects — the check cannot know that, and these are reviewed by hand. */
const optional = {viewsLabelOne: 'only needed where the language inflects the singular'};

const unknown = [];
const stale = [];
for (const lang of languages) {
  const table = dict[lang] || {};
  const missing = Object.keys(english).filter((key) => !(key in table) && !(key in optional));
  const allowed = new Set(known[lang] || []);
  for (const key of missing) if (!allowed.has(key)) unknown.push(`${lang}:${key}`);
  for (const key of allowed) if (!missing.includes(key)) stale.push(`${lang}:${key}`);
}

if (stale.length) {
  console.log(`i18n coverage: ${stale.length} known gap(s) are filled now — remove them from scripts/i18n-known-gaps.json: ${stale.join(', ')}`);
}
if (unknown.length) {
  console.error('i18n coverage: English strings a language does not carry (they would show in English):');
  for (const item of unknown) console.error('  ' + item);
  console.error('Add the translations, or record the gap in scripts/i18n-known-gaps.json if it is deliberate.');
  process.exit(1);
}
const knownCount = languages.reduce((n, lang) => n + ((known[lang] || []).length), 0);
console.log(`i18n coverage: no gaps (${knownCount} recorded, ${Object.keys(optional).length} optional key)`);
