'use strict';
/* qa4/map3.js <expectedBuild> <pan|zoom|clamp> — جولات قصيرة منفصلة للخريطة. */
const puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const MODE = process.argv[3] || 'pan';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  const client = await p.target().createCDPSession();
  await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 160; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(1500);
  let build = null;
  for (let i = 0; i < 15; i++) { build = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null); if (build) break; await sleep(300); }
  const out = { build, mode: MODE, steps: [], errs };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  const snap = () => p.evaluate(() => {
    let m = null; try { m = window.__ct4.map ? window.__ct4.map() : null; } catch (e) { m = { err: String(e) }; }
    const rect = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), disp: getComputedStyle(e).display }; };
    let dc = null, fps = null; try { const pf = window.__ct4.perf(); dc = pf.dc; fps = Math.round((window.__ct4.engine.getFps() || 0) * 10) / 10; } catch (e) { }
    return { m, small: rect('#ct4map'), big: rect('#ct4mapback'), dc, fps };
  }).catch((e) => ({ err: String(e).slice(0, 80) }));
  const tap = async (sel) => { const r = await p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) }; }, sel); if (!r) return false; const tp = [{ x: r.x, y: r.y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp }); await sleep(50); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp }); await sleep(400); return true; };
  await tap('#lobby [data-mode="play"]');
  await p.keyboard.down('KeyW'); await sleep(800); await p.keyboard.up('KeyW');
  out.steps.push({ step: 'before', s: await snap() });
  await p.evaluate(() => { try { window.__ct4.toggleMap(true); } catch (e) { } }).catch(() => { });
  await sleep(500);
  out.steps.push({ step: 'opened', s: await snap() });
  const c = await p.evaluate(() => { const e = document.querySelector('#ct4mapback'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; });
  out.center = c;
  const samples = [];
  if (c && MODE === 'pan') {
    for (let i = 0; i < 3; i++) { await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.mouse.move(c.x + 70, c.y + 45, { steps: 3 }); await p.mouse.up(); await sleep(120); samples.push(await snap()); }
  } else if (c && MODE === 'zoom') {
    for (let i = 0; i < 14; i++) { await p.mouse.move(c.x, c.y); await p.mouse.wheel({ deltaY: -120 }); await sleep(45); }
    await sleep(250); samples.push(await snap());
    for (let i = 0; i < 30; i++) { await p.mouse.move(c.x, c.y); await p.mouse.wheel({ deltaY: 120 }); await sleep(30); }
    await sleep(250); samples.push(await snap());
  } else if (c && MODE === 'clamp') {
    for (let i = 0; i < 14; i++) { await p.mouse.move(c.x, c.y); await p.mouse.wheel({ deltaY: -120 }); await sleep(40); }
    await sleep(200);
    for (let i = 0; i < 2; i++) { await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.mouse.move(c.x + 360, c.y + 260, { steps: 4 }); await p.mouse.up(); await sleep(100); }
    samples.push(await snap());
    await p.mouse.click(c.x, c.y, { clickCount: 2, delay: 40 }); await sleep(450);
    samples.push(await snap());
  }
  out.samples = samples.map((s) => ({ m: s.m, dc: s.dc, fps: s.fps, big: s.big }));
  out.steps.push({ step: 'after', s: await snap() });
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
