'use strict';
/* qa4/speeddrive2.js — السرعة بالسواقة الفعلية عن طريق لمس زرار البنزين/الرجوع.
 * node qa4/speeddrive2.js <expectedBuild> [driveSec] [revSec]
 */
const puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const D = Number(process.argv[3] || 40), R = Number(process.argv[4] || 18);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  const client = await p.target().createCDPSession();
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 160; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(1500);
  let build = null;
  for (let i = 0; i < 15; i++) { build = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null); if (build) break; await sleep(300); }
  const out = { build, drive: [], reverse: [], maxKmh: 0, maxReverse: 0, errs };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  const tapOnce = async (sel) => { const r = await p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) }; }, sel); if (!r) return null; const tp = [{ x: r.x, y: r.y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp }); await sleep(50); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp }); return r; };
  await tapOnce('#lobby [data-mode="play"]'); await sleep(1000);
  out.lobbyClosed = await p.evaluate(() => !(window.__ct4.lobby && window.__ct4.lobby().open)).catch(() => null);
  const findBtn = (re) => p.evaluate((src) => { const rx = new RegExp(src); const els = [...document.querySelectorAll('button,[data-k]')].filter((e) => rx.test((e.textContent || '') + ' ' + (e.getAttribute('data-k') || ''))); if (!els.length) return null; const r = els[0].getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), label: (els[0].textContent || '').trim().slice(0, 20) }; }, re.source);
  const gas = await findBtn(/بنزين/); out.gas = gas;
  const rev = await findBtn(/رجوع|خلف|R\b/); out.rev = rev;
  const st = () => p.evaluate(() => { try { const s = window.__qa.state(); const v = (typeof s.speed === 'number' ? s.speed : (s.kmh || 0)); return { kmh: Math.round(v * 10) / 10, speed: s.speed, nan: !!s.nan, x: s.x, z: s.z, dmg: s.dmg }; } catch (e) { return null; } }).catch(() => null);
  await p.keyboard.down('KeyW');
  { const t0 = Date.now(); while (Date.now() - t0 < D * 1000) { const s = await st(); if (s) { out.drive.push(s); out.maxKmh = Math.max(out.maxKmh, s.kmh || 0); } await sleep(400); } }
  await p.keyboard.up('KeyW');
  await sleep(700);
  await p.keyboard.down('KeyS');
  // ١) فرملة لحد الوقوف (من غير احتساب)
  for (let i = 0; i < 40; i++) { const s = await st(); if (s && Math.abs(s.kmh || 0) <= 2) break; await sleep(300); }
  await sleep(300);
  // ٢) رجوع نظيف من الوقوف
  { const t1 = Date.now(); while (Date.now() - t1 < R * 1000) { const s = await st(); if (s) { out.reverse.push(s); out.maxReverse = Math.max(out.maxReverse, Math.abs(s.kmh || 0)); } await sleep(400); } }
  await p.keyboard.up('KeyS');
  out.tail = out.drive.slice(-5); out.revTail = out.reverse.slice(-5);
  console.log(JSON.stringify(out));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
