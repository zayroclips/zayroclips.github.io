#!/usr/bin/env node
// Copy only the public channel site into the Cloudflare Pages output tree.
//
// The allowlist below is the gate: a file reaches zayroclips.pages.dev only if
// its name matches it. That is deliberate (fail-closed), but a silent drop is
// not: a new file that is in neither the allowlist nor the ignore list stops the
// build and names itself, so adding a file to the site is a decision someone
// makes in the same commit, not an accident nobody notices.
import {cpSync, mkdirSync, readdirSync, rmSync, statSync} from 'node:fs';
import {join, relative, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = join(root, 'dist');
rmSync(out, {recursive: true, force: true});
mkdirSync(out, {recursive: true});

const rootAssets = /^(?:(?:404|about|blog|community|contact|copyright|delete-request|games|index|playlists|privacy|socials|terms|videos)\.html|(?:styles|enhance|pages)\.css|(?:app|config|lang|redirect-old-host|sw|lang-pages\.[a-z]{2})\.js|_redirects|_headers|favicon\.ico|manifest\.webmanifest|robots\.txt|sitemap\.xml)$/;
const assetFiles = /\.(?:png|jpe?g|webp|svg|mp4)$/i;
const optionalPaths = ['admin', 'aetherpins', 'assets/i18n-pages.json', 'bot', 'comments', 'data/posts-i18n.js', 'data/videos.json', 'data/playlists.json', 'lang', 'v3'];

function copy(path) {
  cpSync(join(root, path), join(out, path), {recursive: true});
}

for (const entry of readdirSync(root)) if (rootAssets.test(entry)) copy(entry);
for (const entry of readdirSync(join(root, 'assets'), {withFileTypes: true})) {
  if (entry.isFile() && assetFiles.test(entry.name)) copy('assets/' + entry.name);
}
for (const path of optionalPaths) {
  try { copy(path); } catch (e) { /* optional, may not be built yet */ }
}

/* Everything the build copied, as repo-relative paths. */
function walk(dir, base = '') {
  const found = [];
  for (const entry of readdirSync(dir, {withFileTypes: true})) {
    const rel = base ? base + '/' + entry.name : entry.name;
    if (entry.isDirectory()) found.push(...walk(join(dir, entry.name), rel));
    else found.push(rel);
  }
  return found;
}
const published = new Set(walk(out));

/* Repo files that are deliberately not part of the public site. A path here is a
   statement ("this is not shipped, on purpose"), so it needs no allowlist entry. */
const IGNORE = [
  /^\.git\//, /^node_modules\//, /^dist\//, /^\.wrangler\//, /^\.cache\//,
  /^office\//, /^office-src\//, /^reports\//, /^scripts\//, /^tools\//, /^tests\//,
  /^build\//, /^functions\//, /^_data\//, /^\.github\//, /^\.githooks\//, /^docs\//, /^aetherpins-src\//,
  /^assets\/models\//,
  /^data\/(?!posts-i18n\.js$|videos\.json$|playlists\.json$)/,
  /^[^/]+\.md$/, /^[^/]+\.patch$/, /^[^/]+\.json\.bak$/,
  /^\.gitignore$/, /^\.gitattributes$/, /^\.editorconfig$/, /^\.gates\.local$/,
  /^\.DS_Store$/, /^[^/]+\.log$/,
  /^test\.sh$/, /^package(-lock)?\.json$/,
];

const skippedDirs = new Set(['.git', 'node_modules', 'dist']);
const unaccounted = [];
(function scan(dir, base = '') {
  for (const entry of readdirSync(dir, {withFileTypes: true})) {
    const rel = base ? base + '/' + entry.name : entry.name;
    if (entry.isDirectory()) {
      if (skippedDirs.has(entry.name)) continue;
      scan(join(dir, entry.name), rel);
      continue;
    }
    const posix = rel.split(sep).join('/');
    if (published.has(posix)) continue;
    if (IGNORE.some((re) => re.test(posix))) continue;
    unaccounted.push(posix);
  }
})(root);

if (unaccounted.length) {
  console.error('build-public-pages: these files would not be published and are not ignored:');
  for (const f of unaccounted.sort()) console.error('  ' + f);
  console.error('');
  console.error('Add each one to rootAssets/optionalPaths above (to publish it) or to IGNORE');
  console.error('(to keep it out on purpose), then run the build again. Failing instead of');
  console.error('dropping it in silence is the point: a new file must not 404 unnoticed.');
  process.exit(1);
}

console.log('build-public-pages: ' + published.size + ' files -> dist');
