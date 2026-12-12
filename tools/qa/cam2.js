'use strict';
/* qa4/cam2.js — الكاميرا على سرعات محددة + كشف أي قفزة بين قراءتين متتاليتين. */
const puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const TARGETS = [0, 21, 40, 55, 69, 81, 96, 108];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  const client = await p.target().createCDPSession();
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 160; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(1500);
  let build = null;
  for (let i = 0; i < 15; i++) { build = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null); if (build) break; await sleep(300); }
  const out = { build, samples: [], byTarget: [], maxJump: null, jumpAt: null, errs };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  const btn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), open: !!(window.__ct4.lobby && window.__ct4.lobby().open) }; }).catch(() => null);
  if (btn && btn.open) { const tp = [{ x: btn.x, y: btn.y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp }); await sleep(900); }
  const probe = () => p.evaluate(() => { try { const c = window.__qa.camProbe(); const dx = c.cam[0] - c.car[0], dy = c.cam[1] - c.car[1], dz = c.cam[2] - c.car[2]; const h = Math.sqrt(dx * dx + dz * dz); const d = Math.sqrt(dx * dx + dy * dy + dz * dz); return { dist: Math.round(d * 100) / 100, horiz: Math.round(h * 100) / 100, height: Math.round(dy * 100) / 100, pitch: Math.round(Math.atan2(dy, h) * 180 / Math.PI * 10) / 10, camMode: c.camMode, speed: Math.round((window.__qa.state().speed || 0) * 10) / 10 }; } catch (e) { return { err: String(e).slice(0, 50) }; } }).catch(() => ({}));
  out.samples.push({ phase: 'idle', s: await probe() });
  await p.keyboard.down('KeyW');
  for (let i = 0; i < 26; i++) { await sleep(750); out.samples.push({ phase: 'drive', s: await probe() }); }
  await p.keyboard.up('KeyW');
  const good = out.samples.filter((x) => x.s && typeof x.s.dist === 'number');
  for (const t of TARGETS) { const best = good.reduce((a, x) => (Math.abs((x.s.speed || 0) - t) < Math.abs((a.s.speed || 0) - t) ? x : a), good[0]); out.byTarget.push({ target: t, got: best.s.speed, dist: best.s.dist, horiz: best.s.horiz, height: best.s.height, pitch: best.s.pitch }); }
  let mj = 0, at = null;
  for (let i = 1; i < good.length; i++) { const d = Math.abs(good[i].s.dist - good[i - 1].s.dist); if (d > mj) { mj = d; at = { from: good[i - 1].s.speed, to: good[i].s.speed, fromDist: good[i - 1].s.dist, toDist: good[i].s.dist, dpitch: Math.round((good[i].s.pitch - good[i - 1].s.pitch) * 10) / 10 }; } }
  out.maxJump = Math.round(mj * 100) / 100; out.jumpAt = at; out.maxSpeed = Math.max(...good.map((x) => x.s.speed || 0));
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
