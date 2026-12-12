'use strict';
/* qa4/perf.js — الرقم الرسمي للأداء: نفس اللينك، نفس الـviewport، جودة اللعبة الطبيعية مقابل high.
 *
 * الطريقة (المتفق عليها مع Main):
 *   - نفس اللينك الحي + مفتاح البوابة، 390×844 · DPR3 · touch · CPU ×4
 *   - ضغطة لمس حقيقية على «ادخل المدينة» قبل أي قياس
 *   - بعد فريمات مرسومة (مفيش noRender)، عينات كل 600ms: واقفة 8 عينات ثم سواقة 8 عينات
 *   - dc الرسمي من __ct4.perf().dc (عدّاد Babylon لنداءات الرسم بما فيها دفعات instanced)
 *   - مثلثات من __ct4.perf().triangles (نفس عدّاد اللعبة)
 *   - تكستشر: كاش المحرك، كل تكستشر w*h*4*1.34 (mipmaps تقديري)، ÷1048576
 *
 * node qa4/perf.js [tag] [default|high]
 */
const https = require('https'), puppeteer = require('puppeteer-core');
const get = (u) => new Promise((res, rej) => https.get(u, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(Buffer.concat(c).toString())); }).on('error', rej));
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const Q = (process.argv[3] || 'default') === 'high' ? 'high' : '';
const MODE = (process.argv[4] || 'mobile') === 'desktop' ? 'desktop' : 'mobile';
const PIN = process.env.CT4_PIN_TAG || ''; // تثبيت باندل بناء قديم للمقارنة (مثال CT4_PIN_TAG=b131)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  if (MODE === 'desktop') await p.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  else await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = [], failed = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  p.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url().slice(-50)); });
  if (PIN) {
    await p.setRequestInterception(true);
    p.on('request', (r) => {
      const u = r.url();
      if (/bundle\.[^/]+\.qa\.js(\?.*)?$/.test(u)) { try { return r.continue({ url: u.replace(/bundle\.[^/]+\.qa\.js/, 'bundle.' + PIN + '.qa.js') }); } catch (e) { } }
      try { r.continue(); } catch (e) { }
    });
  }
  const client = await p.target().createCDPSession();
  await client.send('Emulation.setCPUThrottlingRate', { rate: MODE === 'desktop' ? 1 : 4 });
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 120; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(2500);
  const out = { build: await p.evaluate(() => window.__ct4.build), mode: MODE, qualityArg: Q || 'game-default' };
  if (EXPECT && out.build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build: out.build, expect: EXPECT })); await b.close(); process.exit(1); }
  const btn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), open: !!(window.__ct4.lobby && window.__ct4.lobby().open) }; });
  out.lobby = btn;
  if (btn && btn.open) {
    if (MODE === 'desktop') {
      await p.mouse.click(btn.x, btn.y);
      await sleep(800);
    } else {
      const tp = [{ x: btn.x, y: btn.y, radiusX: 6, radiusY: 6, force: 1 }];
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp });
      await sleep(60);
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp });
      await sleep(800);
    }
  }
  out.lobbyClosed = await p.evaluate(() => !(window.__ct4.lobby && window.__ct4.lobby().open));
  if (Q) { await p.evaluate((q) => { try { window.__ct4.setQuality(q); } catch (e) { } }, Q); await sleep(1800); }
  out.qualityNow = await p.evaluate(() => window.__ct4.quality && window.__ct4.quality());
  const sample = () => p.evaluate(() => {
    const perf = window.__ct4.perf(), s = window.__ct4.scene, e = window.__ct4.engine;
    let stats = null; try { stats = window.__ct4.stats ? window.__ct4.stats() : null; } catch (x) { }
    let bytes = 0, n = 0; const cache = e.getLoadedTexturesCache ? e.getLoadedTexturesCache() : [];
    for (const it of cache) {
      let w = null, h = null;
      try { if (it && it.getSize) { const z = it.getSize(); if (z && z.width) { w = z.width; h = z.height; } } } catch (x) { }
      if (w == null && it && it.width && it.height) { w = it.width; h = it.height; }
      if (w && h) { bytes += w * h * 4 * 1.34 * (it.isCube ? 6 : 1); n++; }
    }
    return { dc: perf.dc, dcMax: perf.max, tri: perf.triangles, active: perf.active, meshes: s.meshes.length, texN: n, texMB: Math.round(bytes / 1048576 * 10) / 10, fps: Math.round(e.getFps() * 10) / 10, cars: stats ? stats.cars : null, peds: stats ? stats.peds : null, phys: stats ? stats.phys_bodies : null };
  });
  out.idle = []; for (let i = 0; i < 8; i++) { await sleep(600); out.idle.push(await sample()); }
  await p.keyboard.down('KeyW'); await sleep(1500);
  out.drive = []; for (let i = 0; i < 8; i++) { await sleep(600); out.drive.push(await sample()); }
  await p.keyboard.up('KeyW');
  out.errs = errs; out.failed = failed;
  console.log(JSON.stringify(out));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
