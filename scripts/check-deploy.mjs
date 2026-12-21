#!/usr/bin/env node
/* بعد كل push: هل النشر على Cloudflare Pages نجح فعلاً؟
   الستامب الحى لازم يطابق الستامب المحلى. أى فرق = فشل، وبيرجع بكود 1.
   الاستخدام: node scripts/check-deploy.mjs [--wait 120] [--host https://zayroclips.pages.dev] */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const get = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const host = get('host', 'https://zayroclips.pages.dev').replace(/\/$/, '');
const waitS = Number(get('wait', 0));
const stampOf = (s) => (s.match(/20\d{10}/) || [])[0] || null;

const localHtml = readFileSync(join(root, 'index.html'), 'utf8');
const localSw = readFileSync(join(root, 'sw.js'), 'utf8');
const want = stampOf(localHtml);
if (!want) { console.error('✗ مفيش ستامب محلى فى index.html — شغّل node scripts/stamp.mjs الأول'); process.exit(1); }

const paths = ['/', '/community', '/games', '/blog', '/videos', '/sw.js', '/config.js', '/aetherpins/'];
async function probe() {
  /* مفيش cache-busting: Cloudflare بيخزّن كل URL بكويرى مختلف لوحده، فـ?cb=
     بيرجّع نسخ قديمة ويعطي نتيجة غلط. الصفحات بتتبعت بـmust-revalidate. */
  const out = {};
  for (const p of paths) {
    const r = await fetch(host + p, { redirect: 'follow', headers: { 'cache-control': 'no-cache' } });
    out[p] = { code: r.status, body: await r.text() };
  }
  const liveHtml = out['/'].body;
  const liveSw = out['/sw.js'].body;
  return {
    got: stampOf(liveHtml),
    gotSw: stampOf(liveSw),
    codes: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.code])),
    html: liveHtml,
  };
}

const deadline = Date.now() + waitS * 1000;
let r;
for (;;) {
  try { r = await probe(); } catch (e) { r = { error: String(e) }; }
  const ok = r.got === want && r.gotSw === want;
  if (ok || Date.now() >= deadline) break;
  await new Promise((res) => setTimeout(res, 10000));
}

if (r.error) { console.error('✗ مش قادر أوصل للموقع: ' + r.error); process.exit(1); }

const bad = Object.entries(r.codes).filter(([, c]) => c !== 200);
const mism = [];
if (r.got !== want) mism.push(`index.html: حى=${r.got || 'مفيش'} محلى=${want}`);
if (r.gotSw !== want) mism.push(`sw.js: حى=${r.gotSw || 'مفيش'} محلى=${want}`);

/* الستامب لوحده مش كفاية: كوميت بيضيف مجلد من غير ما يلمس HTML مابيغيّرش الستامب.
   فالمسارات لازم كلها ترد 200، وأى مسار ناقص = فشل. */
if (mism.length || bad.length) {
  console.error('✗ النشر فاشل أو لسه ماوصلش:');
  for (const m of mism) console.error('   ' + m);
  for (const [p, c] of bad) console.error(`   ${p} → HTTP ${c}`);
  console.error('   اتأكد من آخر deployment على Cloudflare Pages (لو البيلد فشل، الرسالة بتقول الملف المرفوض).');
  process.exit(1);
}

/* اللعبة: الصفحة لازم تحمّل asset موجود فعلاً — مش بس ترجع 200 */
let assetOk = true, assetNote = '';
const gameHtml = await (await fetch(host + '/aetherpins/', { redirect: 'follow' })).text();
const m = /assets\/index-[A-Za-z0-9]+\.js/.exec(gameHtml);
if (m) {
  const ar = await fetch(host + '/aetherpins/' + m[0], { redirect: 'follow' });
  assetOk = ar.status === 200;
  assetNote = m[0] + ' → ' + ar.status;
}

/* الفورم لازم يكون موجود على الحى، مش بس الكود */
const hasForm = r.html.includes('id="commentForm"') || (await (await fetch(host + '/community?cb=' + Date.now())).text()).includes('id="commentForm"');
const consent = (await (await fetch(host + '/community?cb=' + Date.now())).text()).includes('commentConsentBox');
if (!assetOk) { console.error('✗ الصفحة بتشاور على asset مش موجود: ' + assetNote); process.exit(1); }
console.log(`✓ النشر ناجح — الستامب الحى ${want} = المحلى، ${paths.length} مسار كلهم 200، asset اللعبة ${assetNote || 'مش على الصفحة'}، فورم التعليقات ${hasForm ? 'موجود' : 'ناقص'}، checkbox ${consent ? 'موجود' : 'ناقص'}`);
process.exit(hasForm && consent ? 0 : 1);
