'use strict';
/* qa4/speeddrive.js — السرعة بالسواقة الفعلية: بنزين لحد السقف، وبعدها رجوع، مع أقصى رقم على العداد.
 * node qa4/speeddrive.js <expectedBuild> [driveSec] [revSec]
 */
const puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const D = Number(process.argv[3] || 40), R = Number(process.argv[4] || 25);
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
  const out = { build, drive: [], reverse: [], maxKmh: 0, maxReverse: 0, errs };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  const st = () => p.evaluate(() => { try { const s = window.__qa.state(); return { kmh: Math.round((s.kmh || 0) * 10) / 10, nan: !!s.nan, y: s.y }; } catch (e) { return null; } }).catch(() => null);
  const btn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), open: !!(window.__ct4.lobby && window.__ct4.lobby().open) }; }).catch(() => null);
  if (btn && btn.open) { const client = await p.target().createCDPSession(); const tp = [{ x: btn.x, y: btn.y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp }); await sleep(900); }
  await p.keyboard.down('KeyW');
  const t0 = Date.now();
  while (Date.now() - t0 < D * 1000) { const s = await st(); if (s) { out.drive.push(s); out.maxKmh = Math.max(out.maxKmh, s.kmh || 0); } await sleep(400); }
  await p.keyboard.up('KeyW');
  await sleep(600);
  // رجوع: فرملة لحد الوقوف ثم S
  await p.keyboard.down('KeyS'); await sleep(2500); await p.keyboard.up('KeyS');
  await sleep(300);
  await p.keyboard.down('KeyS');
  const t1 = Date.now();
  while (Date.now() - t1 < R * 1000) { const s = await st(); if (s) { out.reverse.push(s); out.maxReverse = Math.max(out.maxReverse, Math.abs(s.kmh || 0)); } await sleep(400); }
  await p.keyboard.up('KeyS');
  out.tail = out.drive.slice(-6); out.revTail = out.reverse.slice(-6);
  console.log(JSON.stringify(out));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
