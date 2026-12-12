'use strict';
/* qa4/inpage.js — يشغّل دوال __qa جوه الصفحة الحية (مسار qa=1) من غير أي patching للباندل.
 * node qa4/inpage.js <expectedBuild> name[:arg] ...
 * مثال: node qa4/inpage.js b131 brakeTest radiusTest radarProbe:100
 */
const https = require('https'), puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const CALLS = process.argv.slice(3);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage(); await p.setViewport({ width: 480, height: 320 });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 140; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  // استنى استقرار الصفحة (اللودر بيعمل replace لـ?v=<build> مرة واحدة)
  await sleep(3000);
  for (let i = 0; i < 20; i++) { const ok = await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => false); if (ok) break; await sleep(500); }
  await sleep(1500);
  const out = { build: await p.evaluate(() => window.__ct4.build), calls: {}, errs };
  if (EXPECT && out.build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build: out.build })); await b.close(); process.exit(1); }
  for (const c of CALLS) {
    const [name, arg] = c.split(':');
    let res;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        res = await p.evaluate((n, a) => { try { return a === undefined ? window.__qa[n]() : window.__qa[n](Number(a)); } catch (e) { return 'ERR ' + String(e); } }, name, arg);
        break;
      } catch (e) { res = 'ERR ' + String(e); await sleep(1500); }
    }
    out.calls[name + (arg ? ':' + arg : '')] = res;
  }
  console.log(JSON.stringify(out));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
