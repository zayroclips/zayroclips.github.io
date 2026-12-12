'use strict';
/* qa4/pinch.js — pinch zoom: هل اللوبي/القوائم/التحكم بيوصلوا scale 2.00، وهل السواقة بتفضل 1.00. */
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
  await sleep(1500);
  let build = null;
  for (let i = 0; i < 15; i++) { build = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null); if (build) break; await sleep(300); }
  const out = { build, steps: [], errs };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  const read = () => p.evaluate(() => {
    const vv = window.visualViewport;
    const meta = document.querySelector('meta[name=viewport]');
    const de = document.documentElement;
    const hit = document.elementFromPoint(Math.round(innerWidth / 2), Math.round(innerHeight / 2));
    let lobby = !!(window.__ct4 && window.__ct4.lobby && window.__ct4.lobby().open);
    let paused = null; try { paused = window.__qa.state().paused; } catch (e) { }
    return { scale: vv ? Math.round(vv.scale * 1000) / 1000 : null, vvW: vv ? Math.round(vv.width) : null, vvH: vv ? Math.round(vv.height) : null, innerW: innerWidth, scrollW: de.scrollWidth, clientW: de.clientWidth, meta: meta ? meta.content : null, lobby, paused, centerEl: hit ? (hit.id || hit.tagName) : null };
  }).catch((e) => ({ err: String(e).slice(0, 80) }));
  out.steps.push({ step: 'lobby_scale1', s: await read() });
  await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
  await sleep(600);
  out.steps.push({ step: 'lobby_scale2', s: await read() });
  // اضغط «ادخل المدينة» عند scale 2 واتأكد إنها بتشتغل
  const btn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), open: !!(window.__ct4.lobby && window.__ct4.lobby().open) }; }).catch(() => null);
  out.btn = btn;
  if (btn && btn.open) { const tp = [{ x: btn.x, y: btn.y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp }); await sleep(1000); }
  out.steps.push({ step: 'after_play_tap_scale2', s: await read() });
  out.lobbyClosed = await p.evaluate(() => !(window.__ct4.lobby && window.__ct4.lobby().open)).catch(() => null);
  // أثناء السواقة: هل الزوم اتقفل؟
  await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
  await sleep(400);
  await p.keyboard.down('KeyW'); await sleep(1200); await p.keyboard.up('KeyW');
  out.steps.push({ step: 'driving_scale1', s: await read() });
  await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
  await sleep(700);
  out.steps.push({ step: 'driving_try_scale2', s: await read() });
  out.kmh = await p.evaluate(() => { try { return Math.round(window.__qa.state().speed * 10) / 10; } catch (e) { return null; } }).catch(() => null);
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
