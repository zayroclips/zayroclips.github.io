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

/* الصور كانت من غير ?v=، فصورة بتتبدل بنفس الاسم تفضل في كاش المتصفح ١٠ دقايق
   عند الزائر. الستامب بقى بيتحط على كل صورة كمان: img src، srcset، وurl() في CSS. */
const IMG = /^(?:[^?"']+)\.(?:webp|png|jpe?g|gif|svg|avif|mp4|webm)$/i;
/* الصور اللي على سيرفر تاني (صور يوتيوب) مابنلمسهاش: مش بتتبدل بنفس الاسم،
   والبارامتر بتاعنا مابيخصناش نضيفه على رابط حد تاني. */
const EXTERNAL = /^(?:https?:)?\/\//i;
function stampSrcset(list, stamp) {
  return list.split(',').map((part) => {
    const t = part.trim();
    if (!t) return t;
    const bits = t.split(/\s+/);
    if (!IMG.test(bits[0]) || EXTERNAL.test(bits[0]) || /\?v=/.test(bits[0])) return t;
    bits[0] = bits[0] + '?v=' + stamp;
    return bits.join(' ');
  }).join(', ');
}
function stampImages(html, stamp) {
  return html
    .replace(/(<img\b[^>]*?\bsrc=")([^"?]+)(")/g, (m, a, url, c) => (IMG.test(url) && !EXTERNAL.test(url) ? a + url + '?v=' + stamp + c : m))
    /* لو رابط خارجي اتلوّث بستامب من تشغيل قديم، بنشيله */
    .replace(/((?:https?:)?\/\/[^"'\s,]+\.(?:webp|png|jpe?g|gif|svg|avif))\?v=\d{8,}/gi, '$1')
    .replace(/(\bsrcset=")([^"]*)(")/g, (m, a, list, c) => a + stampSrcset(list, stamp) + c)
    /* بوستر الفيديو والفيديو المحمّل بالـlazy (data-src) نفس الحكاية */
    .replace(/(\b(?:poster|data-src)=")([^"?]+)(")/g, (m, a, url, c) => (IMG.test(url) && !EXTERNAL.test(url) ? a + url + '?v=' + stamp + c : m));
}

const files = readdirSync(root).filter((f) => f.endsWith('.html'));
let touched = 0;
for (const f of files) {
  const p = root + f;
  const s = readFileSync(p, 'utf8');
  const out = stampImages(s.replace(/\?v=\d{8,}/g, '?v=' + next), next);
  if (out !== s) {
    writeFileSync(p, out);
    touched++;
  }
}

/* صور الـCSS (بانر، بوستر الهيرو) نفس الحكاية */
for (const f of ['styles.css', 'pages.css', 'enhance.css']) {
  const p = root + f;
  let css;
  try { css = readFileSync(p, 'utf8'); } catch (e) { continue; }
  const out = css.replace(/url\((["']?)([^)"']+?)(\?v=\d{8,})?\1\)/g, (m, q, url, old) => {
    if (!IMG.test(url)) return m;
    return 'url(' + q + url + '?v=' + next + q + ')';
  });
  if (out !== css) writeFileSync(p, out);
}

const swPath = root + 'sw.js';
const sw = readFileSync(swPath, 'utf8');
const swOut = sw.replace(/const VERSION = "([^"]*?)"/, (m, v) => {
  /* The version carries its own date and the build counter as well as the stamp.
     Only the stamp used to move, so a service worker from the 17th kept saying
     the 17th while serving the 18th's files. Take the date from the stamp we
     just wrote, keep the counter, and never let the date walk backwards. */
  const date = next.slice(0, 4) + '-' + next.slice(4, 6) + '-' + next.slice(6, 8);
  const counter = (v.match(/-v(\d+)/) || [])[1];
  return 'const VERSION = "' + date + (counter ? '-v' + counter : '') + '-' + next + '"';
});
if (swOut !== sw) writeFileSync(swPath, swOut);

console.log('stamp ' + next + ' (was ' + (prev || 'none') + ') on ' + touched + ' html files + sw.js');
