'use strict';
/* qa4/pan.js — mapPanTest: نسبة الحركة للمؤشر عند 1x/2x/3x + قطري + حدود اللوحة.
 * node qa4/pan.js <expectedBuild>
 */
const puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 160; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(1500);
  let build = null;
  for (let i = 0; i < 15; i++) { build = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null); if (build) break; await sleep(300); }
  const out = { build, results: [], view: null, errs };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  const has = await p.evaluate(() => typeof (window.__qa && window.__qa.mapPanTest) === 'function').catch(() => false);
  out.hasPanTest = has;
  if (!has) { console.log(JSON.stringify(out)); await b.close(); process.exit(2); }
  const btn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), open: !!(window.__ct4.lobby && window.__ct4.lobby().open) }; }).catch(() => null);
  if (btn && btn.open) { const client = await p.target().createCDPSession(); const tp = [{ x: btn.x, y: btn.y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp }); await sleep(800); }
  out.lobbyClosed = await p.evaluate(() => !(window.__ct4.lobby && window.__ct4.lobby().open)).catch(() => null);
  await p.evaluate(() => { try { window.__ct4.toggleMap(true); } catch (e) { } }).catch(() => { });
  await sleep(500);
  const run = (dx, dy, z) => p.evaluate((a, b2, c) => { try { return window.__qa.mapPanTest(a, b2, c); } catch (e) { return { err: String(e) }; } }, dx, dy, z).catch((e) => ({ err: String(e).slice(0, 80) }));
  for (const z of [1, 2, 3]) {
    out.results.push({ case: 'x120@' + z + 'x', ret: await run(120, 0, z) });
    out.results.push({ case: 'y120@' + z + 'x', ret: await run(0, 120, z) });
    out.results.push({ case: 'diag120@' + z + 'x', ret: await run(120, 120, z) });
  }
  out.view = await p.evaluate(() => { try { return window.__ct4.map ? window.__ct4.map() : null; } catch (e) { return { err: String(e) }; } }).catch(() => null);
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
