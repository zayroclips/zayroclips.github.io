'use strict';
/* qa4/zoomgesture.js — سقف الزوم بإيماءة إصبعين حقيقية في اللوبي (مش CDP page scale). */
const puppeteer = require('puppeteer-core');
const GAME = process.argv[2] || 'https://zayroclips.github.io/cairo-taxi/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  const client = await p.target().createCDPSession();
  await p.goto(GAME, { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 220; i++) { await sleep(300); const ok = await p.evaluate(() => { const l = document.querySelector('#lobby'); return !!(l && l.getBoundingClientRect().width > 0); }).catch(() => false); if (ok) break; }
  await sleep(900);
  const out = { build: await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null), gestures: [], errs };
  const sc = () => p.evaluate(() => (window.visualViewport ? Math.round(window.visualViewport.scale * 1000) / 1000 : null)).catch(() => null);
  const meta = await p.evaluate(() => { const m = document.querySelector('meta[name=viewport]'); const l = document.querySelector('#lobby'); return { meta: m ? m.content : null, lobbyTouchAction: l ? getComputedStyle(l).touchAction : null, bodyTouchAction: getComputedStyle(document.body).touchAction }; }).catch(() => null);
  out.meta = meta;
  const pinch = async (cx, cy, from, to, steps = 8) => {
    const tp = (d) => [{ x: cx - d / 2, y: cy, id: 1, radiusX: 8, radiusY: 8, force: 1 }, { x: cx + d / 2, y: cy, id: 2, radiusX: 8, radiusY: 8, force: 1 }];
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(from) });
    for (let i = 1; i <= steps; i++) { const d = from + (to - from) * i / steps; await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(d) }); await sleep(35); }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(450);
  };
  out.start = await sc();
  for (let k = 0; k < 4; k++) { await pinch(195, 430, 40, 320); out.gestures.push({ k, scale: await sc() }); }
  out.finalScale = await sc();
  // وشاشة السواقة بعد كده
  const play = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; }).catch(() => null);
  if (play) { const t = [{ x: play.x, y: play.y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: t }); await sleep(900); }
  await p.keyboard.down('KeyW'); await sleep(1000);
  out.drivingBefore = await sc();
  await pinch(195, 420, 40, 320);
  out.drivingAfter = await sc();
  await p.keyboard.up('KeyW');
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
