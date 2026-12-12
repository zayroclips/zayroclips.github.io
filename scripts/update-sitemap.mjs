#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const cwd = fileURLToPath(new URL('../', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
if (git('rev-parse', '--is-shallow-repository') === 'true') throw new Error('Sitemap dates require full Git history');
const staged = process.argv.includes('--staged');
const changed = new Set(staged ? git('diff', '--cached', '--name-only', '--diff-filter=ACMRT', '-z').split('\0') : []);
const day = (timestamp) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Cairo', year:'numeric',month:'2-digit',day:'2-digit' }).format(new Date(timestamp));
const origin = 'https://zayroclips.pages.dev';
const deps = {
  'index.html': ['data/videos.json', 'data/posts-i18n.js'],
  'videos.html': ['data/videos.json'],
  'games.html': ['data/videos.json'],
  'blog.html': ['data/posts-i18n.js'],
  'playlists.html': ['config.js']
};
const tracked = git('ls-files','--','*.html').split('\n');
const urls = new Map();
for (const path of tracked) {
  if (!/^[a-z0-9-]+\.html$/.test(path) || path === '404.html') continue;
  const html = git('show', `${staged ? '' : 'HEAD'}:${path}`);
  if (/<meta\b[^>]*\bname=["']robots["'][^>]*\bnoindex\b/i.test(html)) continue;
  const canonical = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i)?.[1];
  if (!canonical) continue;
  const expected = origin + '/' + (path === 'index.html' ? '' : path.slice(0,-5));
  if (canonical !== expected || urls.has(canonical)) throw new Error(`Unexpected canonical for ${path}`);
  const files = [path, ...(deps[path] || [])];
  const stamp = files.some(f => changed.has(f)) ? (process.env.GIT_COMMITTER_DATE || new Date().toISOString()) : git('log','-1','--format=%cI','HEAD','--',...files);
  if (!stamp) throw new Error(`Missing history for ${path}`);
  urls.set(canonical, day(stamp));
}
if (!urls.has(origin + '/') || !urls.has(origin + '/rules')) throw new Error('Missing required canonical pages');
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + [...urls].sort(([a],[b])=>a.localeCompare(b)).map(([url,date]) => `  <url><loc>${url}</loc><lastmod>${date}</lastmod><changefreq>weekly</changefreq></url>`).join('\n')+'\n</urlset>\n';
const out = new URL('../sitemap.xml', import.meta.url);
if (readFileSync(out,'utf8') !== xml) writeFileSync(out,xml);
console.log(`Sitemap generated: ${urls.size} URLs`);
