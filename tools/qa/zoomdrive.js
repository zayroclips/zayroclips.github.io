'use strict';
/* qa4/zoomdrive.js — هل شاشة السواقة بتفرض 1.00؟ (أ) داخلة من لوبي مزوّم 3×، (ب) داخلة من 1.00 */
const puppeteer = require('puppeteer-core');
const GAME = process.argv[2] || 'https://zayroclips.github.io/cairo-taxi/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const client = await p.target().createCDPSession();
  const read = () => p.evaluate(() => { const vv = window.visualViewport; const m = document.querySelector('meta[name=viewport]'); const hud = document.querySelector('#hud'); return { scale: vv ? Math.round(vv.scale * 1000) / 1000 : null, meta: m ? m.content : null, hudTouch: hud ? getComputedStyle(hud).touchAction : null, bodyTouch: getComputedStyle(document.body).touchAction }; }).catch(() => null);
  const pinch = async (cx, cy, from, to, steps = 8) => {
    const tp = (d) => [{ x: cx - d / 2, y: cy, id: 1, radiusX: 8, radiusY: 8, force: 1 }, { x: cx + d / 2, y: cy, id: 2, radiusX: 8, radiusY: 8, force: 1 }];
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(from) });
    for (let i = 1; i <= steps; i++) { const d = from + (to - from) * i / steps; await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(d) }); await sleep(35); }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(450);
  };
  const out = { build: null, a: {}, b: {} };
  // (أ) لوبي مزوّم 3× ثم دخول المدينة
  await p.goto(GAME, { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 220; i++) { await sleep(300); const ok = await p.evaluate(() => { const l = document.querySelector('#lobby'); return !!(l && l.getBoundingClientRect().width > 0); }).catch(() => false); if (ok) break; }
  await sleep(800);
  out.build = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null);
  await pinch(195, 430, 40, 320);
  out.a.lobbyZoomed = await read();
  const play = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; }).catch(() => null);
  if (play) { const t = [{ x: play.x, y: play.y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: t }); await sleep(1200); }
  out.a.onEnter = await read();
  await p.keyboard.down('KeyW'); await sleep(1500); await p.keyboard.up('KeyW');
  out.a.driving = await read();
  // (ب) تحميل جديد، دخول من 1.00
  await p.goto(GAME, { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 220; i++) { await sleep(300); const ok = await p.evaluate(() => { const l = document.querySelector('#lobby'); return !!(l && l.getBoundingClientRect().width > 0); }).catch(() => false); if (ok) break; }
  await sleep(800);
  out.b.lobby = await read();
  const play2 = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; }).catch(() => null);
  if (play2) { const t = [{ x: play2.x, y: play2.y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: t }); await sleep(1200); }
  out.b.onEnter = await read();
  await p.keyboard.down('KeyW'); await sleep(1200);
  out.b.drivingBeforePinch = await read();
  await pinch(195, 420, 40, 320);
  out.b.drivingAfterPinch = await read();
  await p.keyboard.up('KeyW');
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
