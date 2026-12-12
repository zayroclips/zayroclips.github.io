'use strict';
/* qa4/pan2.js — الحدود: سحبات متتالية عند الحافة، الرجوع جوه اللوحة بعد الرفع، الزوم الأدنى، ولمس السواقة والخريطة مفتوحة. */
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
  const out = { build, drags: [], settle: null, zoomMin: null, touch: {}, errs };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  const view = () => p.evaluate(() => { try { const m = window.__ct4.map(); return m && m.view ? m.view : m; } catch (e) { return { err: String(e) }; } }).catch(() => null);
  const btn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), open: !!(window.__ct4.lobby && window.__ct4.lobby().open) }; }).catch(() => null);
  if (btn && btn.open) { const tp = [{ x: btn.x, y: btn.y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp }); await sleep(800); }
  out.lobbyClosed = await p.evaluate(() => !(window.__ct4.lobby && window.__ct4.lobby().open)).catch(() => null);
  await p.evaluate(() => { try { window.__ct4.toggleMap(true); } catch (e) { } }).catch(() => { });
  await sleep(400);
  await p.evaluate(() => { try { window.__qa.mapPanTest(120, 0, 3); } catch (e) { } }).catch(() => { });
  await sleep(300);
  const c = await p.evaluate(() => { const e = document.querySelector('#ct4mapback'); const r = e.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; });
  // 3 سحبات متتالية لحد الحافة: 300 بكسل يمين كل مرة
  for (let i = 0; i < 3; i++) {
    const v0 = await view();
    await p.mouse.move(c.x - 120, c.y);
    await p.mouse.down();
    await p.mouse.move(c.x + 180, c.y, { steps: 6 });
    await p.mouse.up();
    await sleep(150);
    const v1 = await view();
    const dxPx = 300, sx = (v1 && v1.sx) || 1;
    const worldMoved = (v1 && v0) ? Math.abs(v1.viewX - v0.viewX) : null;
    out.drags.push({ i, v0: v0 && { zoom: v0.zoom, viewX: v0.viewX, inBounds: v0.inBounds, settling: v0.settling }, v1: v1 && { zoom: v1.zoom, viewX: v1.viewX, inBounds: v1.inBounds, settling: v1.settling }, dxPx, sx, worldMoved, ratio: worldMoved !== null ? Math.round(worldMoved / (dxPx * sx) * 1000) / 1000 : null });
  }
  await sleep(2000);
  out.settle = await view();
  // الزوم الأدنى
  for (let i = 0; i < 40; i++) { await p.mouse.move(c.x, c.y); await p.mouse.wheel({ deltaY: 120 }); await sleep(25); }
  await sleep(400);
  out.zoomMin = await view();
  // هل الخريطة مفتوحة بتاكل لمس السواقة؟
  const kmh = () => p.evaluate(() => { try { return Math.round((window.__qa.state().speed || 0) * 10) / 10; } catch (e) { return null; } }).catch(() => null);
  out.touch.kmhBefore = await kmh();
  await p.keyboard.down('KeyW'); await sleep(1500); await p.keyboard.up('KeyW');
  out.touch.kmhAfterWithMapOpen = await kmh();
  await p.evaluate(() => { try { window.__ct4.toggleMap(false); } catch (e) { } }).catch(() => { });
  await sleep(400);
  await p.keyboard.down('KeyW'); await sleep(1500); await p.keyboard.up('KeyW');
  out.touch.kmhAfterMapClosed = await kmh();
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
