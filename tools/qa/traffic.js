'use strict';
/* qa4/traffic.js — فحص اتجاه عربيات المرور: dot(forward, velocity) لازم موجب لكل عربية متحركة.
 * node qa4/traffic.js <expectedBuild> [seconds] [--drive]
 * بياخد عينات مستمرة (افتراضي 25 ث) عشان يغطي تغيير الاتجاه عند الـwaypoints.
 */
const puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const SECS = Number(process.argv[3] || 25);
const DRIVE = process.argv.includes('--drive');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (v) => Math.hypot(v[0], v[1], v[2]) || 1;
function vec(o) {
  if (!o) return null;
  if (Array.isArray(o)) return o.slice(0, 3).map(Number);
  const k = ['x', 'y', 'z'].filter((q) => typeof o[q] === 'number');
  if (k.length === 3) return [Number(o.x), Number(o.y), Number(o.z)];
  return null;
}
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = [], failed = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  p.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url().slice(-40)); });
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 140; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(3000);
  let build = null;
  for (let i = 0; i < 20; i++) { build = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null); if (build) break; await sleep(500); }
  const out = { build, seconds: SECS, drive: DRIVE, samples: 0, carsSeen: 0, movingSeen: 0, negCount: 0, zeroCount: 0, worstDot: null, worstCar: null, perCar: {}, firstErr: null, probeShape: null, errs, failed };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  const hasProbe = await p.evaluate(() => typeof (window.__qa && window.__qa.trafficProbe) === 'function').catch(() => false);
  out.hasProbe = hasProbe;
  if (!hasProbe) { console.log(JSON.stringify(out)); await b.close(); process.exit(2); }
  if (DRIVE) { await p.keyboard.down('KeyW'); }
  const t0 = Date.now();
  while (Date.now() - t0 < SECS * 1000) {
    const raw = await p.evaluate(() => { try { return window.__qa.trafficProbe(); } catch (e) { return 'ERR ' + String(e); } }).catch((e) => 'ERR ' + String(e).slice(0, 60));
    out.samples++;
    if (typeof raw === 'string') { if (!out.firstErr) out.firstErr = raw; await sleep(250); continue; }
    let list = Array.isArray(raw) ? raw : (raw && (raw.cars || raw.list || raw.items)) || null;
    if (!list) { if (!out.firstErr) { out.probeShape = Object.keys(raw || {}).slice(0, 12); out.firstErr = 'no car array in probe result'; } await sleep(250); continue; }
    for (const c of list) {
      const id = c && (c.id !== undefined ? c.id : (c.name || c.idx));
      const fwd = vec(c.forward || c.fwd || c.forwardVector);
      const vel = vec(c.velocity || c.vel || c.linvel);
      if (!fwd || !vel) continue;
      out.carsSeen++;
      const sp = norm(vel);
      if (sp < 0.3) continue; // واقفة
      out.movingSeen++;
      const d = (typeof c.dot === 'number') ? c.dot : dot(fwd.map((x) => x / norm(fwd)), vel.map((x) => x / sp));
      const key = String(id);
      if (!out.perCar[key]) out.perCar[key] = { minDot: d, maxDot: d, n: 0, speedMax: 0 };
      const pc = out.perCar[key];
      pc.n++; pc.minDot = Math.min(pc.minDot, d); pc.maxDot = Math.max(pc.maxDot, d); pc.speedMax = Math.max(pc.speedMax, Math.round(sp * 10) / 10);
      if (d < 0) out.negCount++;
      if (Math.abs(d) < 0.2) out.zeroCount++;
      if (out.worstDot === null || d < out.worstDot) { out.worstDot = Math.round(d * 1000) / 1000; out.worstCar = { id: key, dot: Math.round(d * 1000) / 1000, speed: Math.round(sp * 100) / 100 }; }
    }
    await sleep(250);
  }
  if (DRIVE) { await p.keyboard.up('KeyW'); }
  const cars = Object.entries(out.perCar);
  out.carCount = cars.length;
  out.failingCars = cars.filter(([, v]) => v.minDot < 0).map(([k, v]) => ({ id: k, minDot: Math.round(v.minDot * 1000) / 1000, n: v.n }));
  out.suspectCars = cars.filter(([, v]) => v.minDot >= 0 && v.minDot < 0.5).map(([k, v]) => ({ id: k, minDot: Math.round(v.minDot * 1000) / 1000 }));
  out.pass = out.movingSeen > 0 && out.failingCars.length === 0;
  console.log(JSON.stringify(out));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
