#!/usr/bin/env node
/**
 * Publish the AETHERPINS build into the site folder.
 *
 *   node scripts/deploy.mjs [--dest <dir>] [--no-build] [--dry-run]
 *
 * Vite gives every build a new hashed asset name, so each build writes a fresh
 * `assets/index-<hash>.js` and nothing ever points at the previous one again. Copying with
 * `cp -r dist/. <dest>` keeps those old bundles forever: three builds later the folder is
 * ~24 MB of which ~16 MB is never requested by the game.
 *
 * So this script replaces the previous build instead of piling on top of it: the old `assets/`
 * goes first, then the new build is copied in, then any leftover bundle at the folder root that
 * the new index.html does not reference is removed. The last step is a check, not a promise:
 * every file left in the folder has to be one the new index.html asks for, and every file it
 * asks for has to be there. Anything else exits 1, so a bad folder cannot ship quietly.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, statSync, cpSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name) => args.includes('--' + name);
const opt = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const dryRun = flag('dry-run');
const build = !flag('no-build');
const dest = resolve(opt('dest', join(root, '..', 'zayroclips.github.io', 'aetherpins')));
const dist = join(root, 'dist');

/** Files a build owns: everything under assets/ plus the bundles at the folder root. */
const isBuildOutput = (rel) => rel.startsWith('assets/') || /\.(js|mjs|css|map)$/i.test(rel);

const walk = (dir, base = dir) => {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = join(dir, e.name);
    return e.isDirectory() ? walk(full, base) : [relative(base, full).split('\\').join('/')];
  });
};
const dirSize = (dir) => walk(dir).reduce((n, f) => n + statSync(join(dir, f)).size, 0);
const mb = (bytes) => (bytes / 1048576).toFixed(1) + ' MB';

/* 1. Build. A stale dist/ is as bad as a stale deploy folder, so it goes first. */
if (build) {
  if (dryRun) {
    console.log('would run: rm -rf dist && npm run build');
  } else {
    rmSync(dist, { recursive: true, force: true });
    const r = spawnSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit' });
    if (r.status !== 0) {
      console.error('✗ build failed — nothing was published');
      process.exit(1);
    }
  }
}

if (!existsSync(join(dist, 'index.html'))) {
  console.error(`✗ ${join(dist, 'index.html')} is missing — run the build first`);
  process.exit(1);
}

const built = walk(dist);
const refs = [...readFileSync(join(dist, 'index.html'), 'utf8').matchAll(/(?:src|href)="\.\/([^"]+)"/g)]
  .map((m) => m[1])
  .filter((p) => !p.startsWith('http'));
const missingInBuild = refs.filter((p) => !built.includes(p));
if (missingInBuild.length) {
  console.error('✗ index.html points at files the build did not produce: ' + missingInBuild.join(', '));
  process.exit(1);
}

/* 2. Report what is on disk now, so a folder that grew is visible in the log. */
const before = dirSize(dest);
const beforeFiles = walk(dest);
const stale = beforeFiles.filter((f) => isBuildOutput(f) && !built.includes(f));
console.log(`dest:   ${dest}`);
console.log(`before: ${mb(before)} in ${beforeFiles.length} files`);
if (stale.length) {
  console.log(`stale:  ${stale.length} files from earlier builds (${mb(stale.reduce((n, f) => n + statSync(join(dest, f)).size, 0))})`);
  for (const f of stale) console.log('        - ' + f);
}

if (dryRun) {
  console.log(`would copy ${built.length} files (${mb(dirSize(dist))}) from dist/ and drop the stale ones`);
  process.exit(0);
}

/* 3. Replace, do not pile on. Old assets/ first: its file names are hashes, nothing survives. */
rmSync(join(dest, 'assets'), { recursive: true, force: true });
cpSync(dist, dest, { recursive: true });

/* Leftovers at the folder root (an old index-<hash>.js, a map) are not in the new build: drop them. */
for (const f of walk(dest)) {
  if (isBuildOutput(f) && !f.startsWith('assets/') && !built.includes(f)) rmSync(join(dest, f), { force: true });
}

/* 4. Check the result: the folder must be exactly the build plus whatever is not ours. */
const after = walk(dest);
const orphans = after.filter((f) => isBuildOutput(f) && !built.includes(f));
const absent = refs.filter((p) => !after.includes(p));
const afterSize = dirSize(dest);
console.log(`after:  ${mb(afterSize)} in ${after.length} files`);

if (orphans.length || absent.length) {
  console.error('✗ the deployed folder does not match the build:');
  for (const f of orphans) console.error('   orphan: ' + f);
  for (const f of absent) console.error('   missing: ' + f);
  process.exit(1);
}
if (afterSize > dirSize(dist) * 1.5) {
  console.error(`✗ the folder is ${mb(afterSize)} but the build is ${mb(dirSize(dist))} — something is piling up`);
  process.exit(1);
}
console.log(`✓ deployed ${built.length} files, folder matches the build (${refs.length} references, 0 orphans)`);
