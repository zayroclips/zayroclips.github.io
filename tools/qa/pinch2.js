'use strict';
/* qa4/pinch2.js — pinch حقيقي بإصبعين: في اللوبي (scale 2 + استخدام) وأثناء السواقة (لازم يفضل 1.00). */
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
  const client = await p.target().createCDPSession();
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 160; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(1200);
  let build = null;
  for (let i = 0; i < 15; i++) { build = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null); if (build) break; await sleep(300); }
  const out = { build, steps: [], errs };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  const read = () => p.evaluate(() => { const vv = window.visualViewport; let lobby = !!(window.__ct4 && window.__ct4.lobby && window.__ct4.lobby().open); let paused = null, speed = null; try { const s = window.__qa.state(); paused = s.paused; speed = s.speed; } catch (e) { } return { scale: vv ? Math.round(vv.scale * 1000) / 1000 : null, vvW: vv ? Math.round(vv.width) : null, scrollW: document.documentElement.scrollWidth, lobby, paused, speed: speed === null ? null : Math.round(speed * 10) / 10 }; }).catch((e) => ({ err: String(e).slice(0, 60) }));
  const pinch = async (cx, cy, from, to, steps = 6) => {
    const t1 = [{ x: cx - from / 2, y: cy, id: 1, radiusX: 6, radiusY: 6, force: 1 }, { x: cx + from / 2, y: cy, id: 2, radiusX: 6, radiusY: 6, force: 1 }];
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t1 });
    for (let i = 1; i <= steps; i++) {
      const d = from + (to - from) * i / steps;
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx - d / 2, y: cy, id: 1, radiusX: 6, radiusY: 6, force: 1 }, { x: cx + d / 2, y: cy, id: 2, radiusX: 6, radiusY: 6, force: 1 }] });
      await sleep(30);
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(300);
  };
  out.steps.push({ step: 'start', s: await read() });
  // pinch في اللوبي (لو اللوبي مفتوح)
  if ((await read()).lobby) { await pinch(195, 500, 60, 200); out.steps.push({ step: 'lobby_pinch_in', s: await read() }); }
  // اضغط ادخل المدينة باللمس (يختبر إن الأزرار شغالة بعد الـpinch)
  const btn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), open: !!(window.__ct4.lobby && window.__ct4.lobby().open) }; }).catch(() => null);
  out.btn = btn;
  if (btn && btn.open) { const tp = [{ x: btn.x, y: btn.y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp }); await sleep(900); }
  out.steps.push({ step: 'after_play', s: await read() });
  // سواقة + pinch حقيقي بإصبعين
  await p.keyboard.down('KeyW'); await sleep(1200);
  out.steps.push({ step: 'driving_before_pinch', s: await read() });
  await pinch(195, 420, 60, 220);
  out.steps.push({ step: 'driving_after_pinch', s: await read() });
  await p.keyboard.up('KeyW');
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
