#!/usr/bin/env node
/* Guard: a todos snapshot must not ship without the office rebuild that reads it.

   The office page shows counters baked into the encrypted office data, not live
   todo values. On 17 Dec the data was built at 3:07pm while a todo changed at
   3:30pm, so the page kept showing the older count. This fails the build when
   data/todos_export.json is newer than the encrypted office files it feeds. */
import {execFileSync} from 'node:child_process';
import {readdirSync} from 'node:fs';

const root = new URL('../', import.meta.url).pathname;
const run = (args) => execFileSync('git', args, {cwd: root, encoding: 'utf8'}).trim();

const SOURCE = 'data/todos_export.json';
const TARGETS = ['office/office-db.enc', 'office/tasks-live.enc', 'office/index.html'];

let dirty = false;
try {
  dirty = run(['status', '--porcelain', '--', SOURCE]).length > 0;
} catch (e) {
  dirty = false;
}

const commitTime = (file) => {
  try {
    const out = run(['log', '-1', '--format=%ct', '--', file]);
    return out ? Number(out) : null;
  } catch (e) {
    return null;
  }
};

const srcTime = dirty ? Infinity : commitTime(SOURCE);
if (srcTime === null) {
  console.log('office fresh: no ' + SOURCE + ' in history — nothing to compare');
  process.exit(0);
}

const stale = [];
for (const t of TARGETS) {
  if (!readdirSync(root).length) break;
  const tt = commitTime(t);
  if (tt === null) continue;
  if (srcTime > tt) stale.push(t);
}

if (stale.length) {
  console.error('office fresh: ' + SOURCE + ' is newer than ' + stale.join(', ') + ' — run `node scripts/office-export.mjs` (needs OFFICE_PASS) and commit the encrypted files before pushing');
  process.exit(1);
}

console.log('office fresh: the encrypted office data is not older than ' + SOURCE);
