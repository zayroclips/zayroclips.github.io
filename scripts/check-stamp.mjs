#!/usr/bin/env node
/* Guard: the cache stamp must move forward, and every page must carry the same one.

   A stamp that walks backwards hands out a ?v= link that can open an older
   cached copy, which is exactly what happened on 17 Dec (202612171225 at 10:13,
   then 202612171130 at 11:13). This fails the build instead. */
import {readFileSync, readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

const root = new URL('../', import.meta.url).pathname;
const files = readdirSync(root).filter((f) => f.endsWith('.html'));

const stamps = new Map();
for (const f of files) {
  const s = readFileSync(root + f, 'utf8');
  const found = new Set([...s.matchAll(/\?v=(\d{8,})/g)].map((m) => m[1]));
  if (found.size > 1) {
    console.error('stamp: ' + f + ' carries more than one stamp: ' + [...found].join(', '));
    process.exit(1);
  }
  const one = [...found][0];
  if (one) stamps.set(f, one);
}

const distinct = new Set(stamps.values());
if (distinct.size > 1) {
  console.error('stamp: pages disagree: ' + [...stamps.entries()].map(([f, v]) => f + '=' + v).join(' '));
  process.exit(1);
}
const stamp = [...distinct][0];
if (!stamp) {
  console.error('stamp: no stamp found in any page');
  process.exit(1);
}

const sw = readFileSync(root + 'sw.js', 'utf8');
const swVersion = (sw.match(/const VERSION = "([^"]*)"/) || [])[1] || '';
if (!swVersion.endsWith('-' + stamp)) {
  console.error('stamp: sw.js VERSION "' + swVersion + '" does not end with the page stamp ' + stamp);
  process.exit(1);
}

let prev = null;
try {
  const head = execFileSync('git', ['show', 'HEAD:index.html'], {cwd: root, encoding: 'utf8'});
  prev = (head.match(/\?v=(\d{8,})/) || [])[1] || null;
} catch (e) {
  prev = null; /* no history to compare against */
}

if (prev && stamp !== prev && Number(stamp) <= Number(prev)) {
  console.error('stamp: ' + stamp + ' is not newer than the committed stamp ' + prev + ' — a stamp must only move forward');
  process.exit(1);
}

console.log('stamp: ' + stamp + ' on ' + stamps.size + ' pages' + (prev ? ' (previous ' + prev + ')' : ''));
