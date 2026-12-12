'use strict';
/* qa4/pointtest.js — نقطة التعليق (67.5,90): تعدية من 3 اتجاهات على 3 سرعات */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const PX = Number(process.argv[3] || 67.5), PZ = Number(process.argv[4] || 90);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('#lobby'))).catch(() => false)) break; }
  await sleep(700);
  const pt = await p.evaluate(() => { const l = document.querySelector('#lobby [data-mode="play"]'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (pt) await p.mouse.click(pt.x, pt.y);
  await sleep(1000);
  const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(700); }
  const out = await p.evaluate((PX, PZ) => {
    const q = window.__qa, o = { passes: [] };
    o.build = q.state().build;
    try { o.near = q.nearPoint(PX, 1, PZ, 7); } catch (e) { o.nearErr = String(e.message).slice(0, 60); }
    const dirs = [
      { name: 'من الشمال (+z→-z)', sx: PX, sz: PZ + 45, ex: PX, ez: PZ - 40 },
      { name: 'من الجنوب (-z→+z)', sx: PX, sz: PZ - 45, ex: PX, ez: PZ + 40 },
      { name: 'من الشرق (+x→-x)', sx: PX + 45, sz: PZ, ex: PX - 40, ez: PZ }
    ];
    for (const d of dirs) {
      for (const kmh of [12, 25, 40]) {
        q.teleport(d.sx, d.sz, 0, 0); q.step(6, 16.7);
        q.driveTo(d.ex, d.ez, kmh);
        const tr = []; let minD = 1e9, stuck = 0;
        for (let i = 0; i < 14; i++) {
          for (let j = 0; j < 2; j++) q.step(1, 500);
          const s = q.state();
          const dd = Math.hypot(PX - s.x, PZ - s.z);
          if (dd < minD) minD = dd;
          if (Math.abs(s.speed) < 2) stuck++;
          if (i % 3 === 0) tr.push({ i, x: Math.round(s.x * 10) / 10, z: Math.round(s.z * 10) / 10, v: Math.round(Math.abs(s.speed) * 10) / 10, d: Math.round(dd * 10) / 10 });
        }
        q.stopDrive();
        const s = q.state();
        o.passes.push({ dir: d.name, kmh, minDist: Math.round(minD * 10) / 10, stuckSamples: stuck, end: { x: Math.round(s.x * 10) / 10, z: Math.round(s.z * 10) / 10 }, passed: Math.hypot(d.ex - s.x, d.ez - s.z) < 12, tr });
      }
    }
    return o;
  }, PX, PZ).catch((e) => ({ error: 'eval:' + String(e.message).slice(0, 100) }));
  console.log(JSON.stringify({ out, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
