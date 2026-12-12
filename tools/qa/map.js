'use strict';
/* qa4/map.js — خريطة pan/zoom (b137+): الحجم، الزوم والـclamp، الدبل-كليك، أداء الرسم، ولمس السواقة.
 * node qa4/map.js <expectedBuild>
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
  const client = await p.target().createCDPSession();
  await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 130; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(3000);
  let build = null;
  for (let i = 0; i < 20; i++) { build = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null); if (build) break; await sleep(500); }
  const out = { build, steps: [], errs };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  const snap = () => p.evaluate(() => {
    let m = null; try { m = window.__ct4.map ? window.__ct4.map() : null; } catch (e) { m = { err: String(e) }; }
    const rect = (sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y) }; };
    let dc = null, fps = null; try { const pf = window.__ct4.perf(); dc = pf.dc; fps = Math.round((window.__ct4.engine.getFps() || 0) * 10) / 10; } catch (e) { }
    return { m, small: rect('#ct4map'), big: rect('#ct4mapback'), dc, fps };
  }).catch((e) => ({ err: String(e).slice(0, 80) }));
  const tap = async (sel) => {
    const r = await p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) }; }, sel);
    if (!r) return false;
    const tp = [{ x: r.x, y: r.y, radiusX: 6, radiusY: 6, force: 1 }];
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp });
    await sleep(60);
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp });
    await sleep(700);
    return true;
  };
  // اقفل اللوبي
  await tap('#lobby [data-mode="play"]');
  out.steps.push({ step: 'closed_lobby', s: await snap() });
  // سواقة قصيرة عشان fps يبقى ذا معناه
  await p.keyboard.down('KeyW'); await sleep(1200); await p.keyboard.up('KeyW');
  out.steps.push({ step: 'before', s: await snap() });
  // افتح الخريطة الكبيرة
  await tap('#ct4mapbtn');
  out.steps.push({ step: 'opened', s: await snap() });
  const center = await p.evaluate(() => { const e = document.querySelector('#ct4mapback'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; });
  out.center = center;
  // pan: 6 سحبات
  const during = [];
  if (center) {
    for (let i = 0; i < 6; i++) {
      await p.mouse.move(center.x, center.y);
      await p.mouse.down();
      await p.mouse.move(center.x + 60, center.y + 40, { steps: 4 });
      await p.mouse.up();
      await sleep(200);
      during.push(await snap());
    }
  }
  out.steps.push({ step: 'after_pan', s: await snap() });
  out.panSamples = during.map((d) => ({ dc: d.dc, fps: d.fps }));
  // zoom in 12 لفة
  if (center) { for (let i = 0; i < 12; i++) { await p.mouse.move(center.x, center.y); await p.mouse.wheel({ deltaY: -120 }); await sleep(120); } }
  await sleep(400);
  out.steps.push({ step: 'zoom_in_max', s: await snap() });
  // سحب بعيد جدًا عند 3× (clamp)
  if (center) {
    for (let i = 0; i < 4; i++) { await p.mouse.move(center.x, center.y); await p.mouse.down(); await p.mouse.move(center.x + 350, center.y + 250, { steps: 6 }); await p.mouse.up(); await sleep(150); }
  }
  out.steps.push({ step: 'pan_far', s: await snap() });
  // zoom out 25 لفة
  if (center) { for (let i = 0; i < 25; i++) { await p.mouse.move(center.x, center.y); await p.mouse.wheel({ deltaY: 120 }); await sleep(100); } }
  await sleep(400);
  out.steps.push({ step: 'zoom_out_min', s: await snap() });
  // دبل كليك يرجّع
  if (center) { await p.mouse.click(center.x, center.y, { clickCount: 2, delay: 40 }); await sleep(700); }
  out.steps.push({ step: 'dblclick_reset', s: await snap() });
  // هل الخريطة الكبيرة بتاكل لمس السواقة؟
  const gasBtn = await p.evaluate(() => { const els = [...document.querySelectorAll('button,[data-k]')].filter((e) => /بنزين|gas/i.test(e.textContent || '')); if (!els.length) return null; const r = els[0].getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), open: !!(document.querySelector('#ct4mapback') && getComputedStyle(document.querySelector('#ct4mapback')).display !== 'none') }; });
  out.gasBtn = gasBtn;
  const kmh = () => p.evaluate(() => { try { return Math.round((window.__qa.state().kmh || 0) * 10) / 10; } catch (e) { return null; } });
  if (gasBtn) { const tp = [{ x: gasBtn.x, y: gasBtn.y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp }); await sleep(1500); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp }); }
  out.kmhWithMapOpen = await kmh();
  await tap('#ct4mapx');
  await p.keyboard.down('KeyW'); await sleep(1500); await p.keyboard.up('KeyW');
  out.kmhMapClosed = await kmh();
  out.steps.push({ step: 'after', s: await snap() });
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
