#!/usr/bin/env node
/* Bakes the published library into the two pages that show clips.
   The edge middleware renders the same cards from the live feed on every
   request, so this file is the floor, not the ceiling: if data/videos.json is
   ever missing or broken, the committed HTML still carries the last library
   and the page never renders an empty grid.
   Run: node scripts/prerender-cards.mjs
*/
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const feed = JSON.parse(readFileSync(root + 'data/videos.json', 'utf8'));
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const thumb = (id) => 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/hqdefault.jpg';
const small_thumb = (id) => 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/mqdefault.jpg';
const day = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10); };
const compact = (n) => { try { return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(n)); } catch { return String(n); } };
const gameOf = (v) => {
  const g = String(v.game || '').toLowerCase();
  if (g.includes('gta')) return 'GTA VI';
  if (g.includes('fortnite')) return 'Fortnite';
  if (g.includes('minecraft')) return 'Minecraft';
  if (g.includes('ai')) return 'AI Video';
  const s = String(v.title || '').toLowerCase();
  if (/gta|grand theft|lucia/.test(s)) return 'GTA VI';
  if (/fortnite/.test(s)) return 'Fortnite';
  if (/minecraft/.test(s)) return 'Minecraft';
  if (/\bai\b|generated|cinematic/.test(s)) return 'AI Video';
  return 'Other';
};
function card(v) {
  const id = String(v.videoId || '');
  const title = String(v.title || 'Gaming moment');
  const when = day(v.publishedAt);
  const type = String(v.type || 'SHORTS') === 'LONG' ? 'VIDEO' : String(v.type || 'SHORTS');
  /* One view is a view: the prerendered card must agree with the live one,
     or the first paint says "1 VIEWS" until the script rewrites it. */
  const views = typeof v.views === 'number' ? compact(v.views) + (v.views === 1 ? ' VIEW' : ' VIEWS') : 'WATCH MOMENT';
  return '<article class="clip-card">'
    + '<a class="clip-thumb" href="https://www.youtube.com/watch?v=' + esc(id) + '" target="_blank" rel="noopener" aria-label="Watch ' + esc(title) + ' on YouTube">'
    + '<img loading="lazy" width="480" height="360" src="' + esc(thumb(id)) + '" srcset="' + esc(small_thumb(id)) + ' 320w, ' + esc(thumb(id)) + ' 480w" sizes="(max-width:720px) 92vw, 360px" alt="' + esc(title) + '">'
    + '<i class="play" aria-hidden="true">▶</i><small>' + esc(type) + '</small></a>'
    + '<span class="clip-info"><small>' + esc(gameOf(v)) + (when ? ' · ' + esc(when) : '') + '</small>'
    + '<strong>' + esc(title) + '</strong>'
    + '<span class="clip-foot"><span class="clip-views">' + esc(views) + '</span>'
    + '<a href="https://www.youtube.com/watch?v=' + esc(id) + '" target="_blank" rel="noopener">YOUTUBE ↗</a></span>'
    + '</span></article>';
}
const list = (feed.videos || [])
  .filter((v) => v && v.videoId && (!v.publishedAt || new Date(v.publishedAt).getTime() <= Date.now()))
  .sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0));

let changed = 0;
for (const [file, limit] of [['videos.html', 200], ['index.html', 4]]) {
  const path = root + file;
  const before = readFileSync(path, 'utf8');
  const shown = list.slice(0, limit);
  const block = '<!--cards:start-->\n' + shown.map(card).join('\n') + '\n        <!--cards:end-->';
  let after = before.replace(/<!--cards:start-->[\s\S]*?<!--cards:end-->/, block);
  after = after.replace(/(<span id="clipCount">)([^<]*)(<\/span>)/, '$1' + shown.length + ' CLIPS$3');
  if (after !== before) { writeFileSync(path, after); changed++; }
}
console.log(`Prerendered ${list.length} clips (videos.html: ${Math.min(list.length, 200)}, index.html: ${Math.min(list.length, 4)}); ${changed} file(s) updated`);
