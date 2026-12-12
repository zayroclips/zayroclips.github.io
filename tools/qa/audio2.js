'use strict';
/* qa4/audio2.js — audioProbe بعد لمسة حقيقية على «ادخل المدينة» وسواقة، عشان الـAudioContext يتبني.
 * node qa4/audio2.js <expectedBuild>
 */
const puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 120; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(3000);
  let build = null;
  for (let i = 0; i < 20; i++) { build = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null); if (build) break; await sleep(500); }
  const out = { build, before: null, afterTap: null, afterDrive: null, errs };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  const probe = () => p.evaluate(() => { try { return window.__qa.audioProbe(); } catch (e) { return { err: String(e) }; } }).catch((e) => ({ err: String(e).slice(0, 80) }));
  out.before = await probe();
  const btn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), open: !!(window.__ct4.lobby && window.__ct4.lobby().open) }; }).catch(() => null);
  out.btn = btn;
  if (btn && btn.open) {
    const client = await p.target().createCDPSession();
    const tp = [{ x: btn.x, y: btn.y, radiusX: 6, radiusY: 6, force: 1 }];
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp });
    await sleep(70);
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp });
    await sleep(1500);
  }
  out.afterTap = await probe();
  await p.keyboard.down('KeyW'); await sleep(2500);
  out.afterDrive = await probe();
  await p.keyboard.up('KeyW');
  await sleep(500);
  out.afterStop = await probe();
  out.kmh = await p.evaluate(() => { try { return window.__qa.state().kmh; } catch (e) { return null; } }).catch(() => null);
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
