'use strict';
/* qa4/perfdesk.js — نفس أخذ عينات perf.js بالظبط لكن مع تثبيت باندل بناء قديم (مقارنة ديسكتوب b131 ضد b132).
 * node qa4/perfdesk.js <pinTag> <expectBuild>
 */
const puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const PIN = process.argv[2], EXPECT = process.argv[3] || null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  const errs = [], failed = [], seen = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  p.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url().slice(-40)); });
  await p.setRequestInterception(true);
  p.on('request', (r) => { const u = r.url(); if (/bundle\.[^/]+\.js/.test(u)) seen.push(u.split('/').pop()); if (/bundle\.[^/]+\.qa\.js(\?.*)?$/.test(u)) return r.continue({ url: u.replace(/bundle\.[^/]+\.qa\.js/, 'bundle.' + PIN + '.qa.js') }).catch(() => { }); r.continue().catch(() => { }); });
  const client = await p.target().createCDPSession();
  await client.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 120; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(2500);
  // اللودر بيعمل replace لـ?v= بعد ما __ct4 يظهر — استنى استقرار الصفحة قبل أي قراية
  let bld = null;
  for (let i = 0; i < 40; i++) {
    bld = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null);
    if (bld) { await sleep(1200); const again = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null); if (again === bld) break; }
    await sleep(500);
  }
  const out = { pinned: PIN, served: seen, build: bld, mode: 'desktop' };
  if (EXPECT && out.build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build: out.build })); await b.close(); process.exit(1); }
  const btn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), open: !!(window.__ct4.lobby && window.__ct4.lobby().open) }; });
  out.lobby = btn;
  if (btn && btn.open) { await p.mouse.click(btn.x, btn.y); await sleep(800); }
  out.lobbyClosed = await p.evaluate(() => !(window.__ct4.lobby && window.__ct4.lobby().open));
  out.qualityNow = await p.evaluate(() => window.__ct4.quality && window.__ct4.quality());
  const sample = () => p.evaluate(() => {
    const perf = window.__ct4.perf(), s = window.__ct4.scene, e = window.__ct4.engine;
    let stats = null; try { stats = window.__ct4.stats ? window.__ct4.stats() : null; } catch (x) { }
    let bytes = 0, n = 0; const cache = e.getLoadedTexturesCache ? e.getLoadedTexturesCache() : [];
    for (const it of cache) { let w = null, h = null; try { if (it && it.getSize) { const z = it.getSize(); if (z && z.width) { w = z.width; h = z.height; } } } catch (x) { } if (w == null && it && it.width && it.height) { w = it.width; h = it.height; } if (w && h) { bytes += w * h * 4 * 1.34 * (it.isCube ? 6 : 1); n++; } }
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
