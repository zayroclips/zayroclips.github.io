#!/usr/bin/env node
/* One cache stamp for every page, always moving forward.

   The stamp used to be typed by hand, and a hand-typed one can sit ahead of the
   clock: on 17 Dec a stamp of 202612171225 went out at 10:13, so the three
   publishes that followed (11:13, 11:14, 11:16) all wrote smaller numbers and
   the live stamp walked backwards. A ?v= link that walks backwards can open an
   older cached copy.

   This writes the larger of the current time and the stamp already on disk plus
   one minute, so a stamp never repeats and never goes back. */
import {readFileSync, writeFileSync, readdirSync} from 'node:fs';

const root = new URL('../', import.meta.url).pathname;
const pad = (n) => String(n).padStart(2, '0');

function nowStamp() {
  const d = new Date();
  return String(d.getFullYear()) + pad(d.getMonth() + 1) + pad(d.getDate()) + pad(d.getHours()) + pad(d.getMinutes());
}

function currentStamp() {
  const html = readFileSync(root + 'index.html', 'utf8');
  const m = html.match(/\?v=(\d{8,})/);
  return m ? m[1] : null;
}

const prev = currentStamp();
const now = nowStamp();
const next = prev && prev >= now ? String(Number(prev) + 1) : now;

const files = readdirSync(root).filter((f) => f.endsWith('.html'));
let touched = 0;
for (const f of files) {
  const p = root + f;
  const s = readFileSync(p, 'utf8');
  const out = s.replace(/\?v=\d{8,}/g, '?v=' + next);
  if (out !== s) {
    writeFileSync(p, out);
    touched++;
  }
}

const swPath = root + 'sw.js';
const sw = readFileSync(swPath, 'utf8');
const swOut = sw.replace(/const VERSION = "([^"]*?)"/, (m, v) => {
  const head = v.replace(/-\d{8,}$/, '');
  return 'const VERSION = "' + head + '-' + next + '"';
});
if (swOut !== sw) writeFileSync(swPath, swOut);

console.log('stamp ' + next + ' (was ' + (prev || 'none') + ') on ' + touched + ' html files + sw.js');
