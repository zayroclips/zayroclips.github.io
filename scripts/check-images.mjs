/* بوابة: كل صورة/فيديو على صفحات الموقع لازم يكون شايل ?v=<ستامب الصفحة>.
   السبب: الملفات دي بتتبدل بنفس الاسم، وGitHub Pages بيحط max-age=600، فصورة
   بتتبدل تفضل قديمة عند الزائر ١٠ دقايق — وده بيخلي «التغيير نزل» كلام مش مضمون.
   الصور اللي على سيرفر تاني (i.ytimg.com) مستثناة: مش بتتبدل بنفس الاسم. */
import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url).pathname;
const IMG = /\.(webp|png|jpe?g|gif|svg|avif|mp4|webm)$/i;
const EXTERNAL = /^(?:https?:)?\/\//i;
const files = readdirSync(root).filter((f) => f.endsWith('.html'));
let stamp = null;
const problems = [];
for (const f of files) {
  const html = readFileSync(root + f, 'utf8');
  const s = html.match(/\?v=(\d{8,})/);
  if (s) stamp = stamp || s[1];
  const refs = [];
  for (const m of html.matchAll(/<img\b[^>]*?\bsrc="([^"]+)"/g)) refs.push(m[1]);
  for (const m of html.matchAll(/\b(?:poster|data-src)="([^"]+)"/g)) refs.push(m[1]);
  for (const m of html.matchAll(/\bsrcset="([^"]*)"/g)) for (const p of m[1].split(',')) { const u = p.trim().split(/\s+/)[0]; if (u) refs.push(u); }
  for (const u of refs) {
    if (!IMG.test(u) || EXTERNAL.test(u)) continue;
    if (!/\?v=\d{8,}$/.test(u)) problems.push(f + ': ' + u);
  }
}
for (const f of ['styles.css', 'pages.css', 'enhance.css']) {
  let css = '';
  try { css = readFileSync(root + f, 'utf8'); } catch (e) { continue; }
  for (const m of css.matchAll(/url\((["']?)([^)"']+)\1\)/g)) {
    const u = m[2];
    if (!IMG.test(u) || EXTERNAL.test(u)) continue;
    if (!/\?v=\d{8,}$/.test(u)) problems.push(f + ': url(' + u + ')');
  }
}
if (problems.length) {
  console.error('صور من غير ستامب (هتفضل قديمة في الكاش):');
  for (const p of problems.slice(0, 20)) console.error('  ' + p);
  console.error('شغّل: node scripts/stamp.mjs');
  process.exit(1);
}
console.log('بوابة الصور: تمام — كل صورة/فيديو شايل ?v=' + (stamp || '?'));
