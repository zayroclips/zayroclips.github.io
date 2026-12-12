'use strict';
/* qa4/revsteer.js — توجيه الرجوع: yaw rate كل 0.16 ث والزاوية الكلية والفرق بين مجموع التغيير وصافي التغيير.
 * node qa4/revsteer.js <expectedBuild> [holdSec]
 */
const puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const HOLD = Number(process.argv[3] || 3);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const deg = (r) => Math.round(r * 180 / Math.PI * 10) / 10;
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
  const out = { build, samples: [], errs };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  const btn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), open: !!(window.__ct4.lobby && window.__ct4.lobby().open) }; }).catch(() => null);
  if (btn && btn.open) { const tp = [{ x: btn.x, y: btn.y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp }); await sleep(900); }
  const st = () => p.evaluate(() => { try { const s = window.__qa.state(); return { speed: s.speed, heading: s.heading, x: s.x, z: s.z, dmg: s.dmg, paused: s.paused }; } catch (e) { return null; } }).catch(() => null);
  // ١) رجوع لحد 95+ كم/س
  await p.keyboard.down('KeyS');
  let revSpeed = 0;
  for (let i = 0; i < 90; i++) { const s = await st(); if (s) { revSpeed = Math.abs(s.speed || 0); if (revSpeed >= 95) break; } await sleep(250); }
  out.revSpeedAtStart = revSpeed;
  // ٢) شمال كامل مع الرجوع: عينة كل ~0.16 ث قدر الإمكان
  await p.keyboard.down('KeyA');
  const t0 = Date.now(); let prev = await st();
  while (Date.now() - t0 < HOLD * 1000) {
    await sleep(160);
    const s = await st(); if (!s || !prev) { prev = s; continue; }
    let dh = s.heading - prev.heading;
    while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
    out.samples.push({ t: Date.now() - t0, speed: Math.round(s.speed * 10) / 10, dhDeg: deg(dh), yawRateDegPerS: Math.round(deg(dh) / 0.16 * 10) / 10, headingDeg: deg(s.heading), dmg: s.dmg, x: s.x, z: s.z });
    prev = s;
  }
  await p.keyboard.up('KeyA'); await p.keyboard.up('KeyS');
  const tot = out.samples.reduce((a, s) => a + Math.abs(s.dhDeg), 0);
  const net = out.samples.reduce((a, s) => a + s.dhDeg, 0);
  out.sumAbsDeg = Math.round(tot * 10) / 10;
  out.netDeg = Math.round(net * 10) / 10;
  out.maxYawRate = Math.max(...out.samples.map((s) => Math.abs(s.yawRateDegPerS)));
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
