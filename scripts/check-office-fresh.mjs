#!/usr/bin/env node
/* Office data freshness: warn by default, fail only on a half-done office change.

   The office counters are baked into the encrypted data, not read live, so a
   todos snapshot newer than that data means the page shows older numbers. That
   alone must not block an urgent fix elsewhere on the site, so it is a warning.

   It is a failure only when one change touches both the todos snapshot and an
   office file while leaving the encrypted office data alone — that is someone
   working on the office and skipping the export. */
import {execFileSync} from 'node:child_process';

const root = new URL('../', import.meta.url).pathname;
const git = (args) => {
  try {
    return execFileSync('git', args, {cwd: root, encoding: 'utf8'}).replace(/\n+$/, '');
  } catch (e) {
    return '';
  }
};

const SOURCE = 'data/todos_export.json';
const OUTPUTS = ['office/office-db.enc', 'office/tasks-live.enc'];
const OFFICE = /^(office\/|scripts\/office-)/;

const commitTime = (file) => {
  const out = git(['log', '-1', '--format=%ct', '--', file]);
  return out ? Number(out) : null;
};

/* what this change touches: staged + unstaged against HEAD */
const changed = new Set(
  git(['status', '--porcelain'])
    .split('\n')
    .map((l) => l.slice(3).trim())
    .filter(Boolean)
    .flatMap((p) => (p.includes(' -> ') ? p.split(' -> ') : [p]))
);

const touchesTodos = changed.has(SOURCE);
const touchesOffice = [...changed].some((f) => OFFICE.test(f));
const touchesOutputs = OUTPUTS.some((f) => changed.has(f));

if (touchesTodos && touchesOffice && !touchesOutputs) {
  console.error('office fresh: this change edits the todos snapshot and an office file but not the encrypted office data — run `node scripts/office-export.mjs` (needs OFFICE_PASS) and commit ' + OUTPUTS.join(' + '));
  process.exit(1);
}

const srcTime = commitTime(SOURCE);
if (srcTime === null) {
  console.log('office fresh: ' + SOURCE + ' is deliberately not tracked (privacy) — nothing to compare');
  process.exit(0);
}

const older = OUTPUTS.filter((f) => {
  const t = commitTime(f);
  return t !== null && srcTime > t;
});

if (older.length) {
  console.log('office fresh: warning — ' + SOURCE + ' is newer than ' + older.join(', ') + ', so the office page shows counters from before that change. Run `node scripts/office-export.mjs` when convenient; this does not block the build.');
} else {
  console.log('office fresh: the encrypted office data is not older than ' + SOURCE);
}
