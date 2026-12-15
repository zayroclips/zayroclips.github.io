#!/usr/bin/env node
/* Splits lang.js into one runtime file per language.
   lang.js stays the single source of truth (the SSR bundle and the translation
   tooling read it), and this script writes the per-language files the browser
   actually loads: a visitor fetches their own language plus English, not all
   eleven. Run with --check to verify the files are in sync without writing. */
import vm from 'node:vm';
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const LANGS = ['en', 'ar', 'es', 'pt', 'de', 'hi', 'id', 'ja', 'fr', 'it', 'ru'];

const ctx = vm.createContext({window: {}});
vm.runInContext(readFileSync(root + 'lang.js', 'utf8'), ctx);
const dict = ctx.window.ZAYRO_I18N || {};

const outDir = root + 'lang/';
if (!existsSync(outDir)) mkdirSync(outDir);

const missing = LANGS.filter((c) => !dict[c]);
if (missing.length) {
  console.error('split-lang: lang.js is missing: ' + missing.join(', '));
  process.exit(1);
}

const check = process.argv.includes('--check');
let drift = [];

for (const code of LANGS) {
  /* One assignment per file, same order as lang.js, so the output is stable. */
  /* Merge, never replace: on an English page the page strings (lang-pages.en.js)
     are already in the HTML and load first, and they win for their own keys. A
     plain assignment here would wipe them. */
  const body = 'window.ZAYRO_I18N=window.ZAYRO_I18N||{};\n'
    + '(function(s,d){s.' + code + '=s.' + code + '||{};for(var k in d){if(!(k in s.' + code + '))s.' + code + '[k]=d[k];}})'
    + '(window.ZAYRO_I18N,' + JSON.stringify(dict[code]) + ');\n';
  const file = outDir + 'core.' + code + '.js';
  if (check) {
    const have = existsSync(file) ? readFileSync(file, 'utf8') : '';
    if (have !== body) drift.push(file.replace(root, ''));
  } else {
    writeFileSync(file, body);
  }
}

if (check) {
  if (drift.length) {
    console.error('split-lang: out of date, run `node scripts/split-lang.mjs`:');
    for (const f of drift) console.error('  ' + f);
    process.exit(1);
  }
  console.log('split-lang: ' + LANGS.length + ' language files in sync');
} else {
  console.log('split-lang: wrote ' + LANGS.length + ' files to lang/');
}
