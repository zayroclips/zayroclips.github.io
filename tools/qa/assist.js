'use strict';
/* qa4/assist.js — مساعدة الاقتراب: هل العربية بتلف ناحية الزبون لوحدها داخل 22–32م؟ */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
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
  const res = await p.evaluate(() => {
    const q = window.__qa, out = { trials: [] };
    const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
    const st = () => q.state();
    out.build = st().build;
    // اقفل مشوار سريع بالتليمبورت عشان تبدأ مهمة جديدة بحالة pickup
    const pkt = q.pickupTest(), sA = st();
    const spA = ((pkt && pkt.spots) || []).slice().sort((a, b) => Math.hypot(a.x - sA.x, a.z - sA.z) - Math.hypot(b.x - sA.x, b.z - sA.z))[0];
    if (spA) { q.teleport(spA.x, spA.z, 0, 0); q.step(120, 16.7); const gA = q.goal(); if (gA) { q.teleport(gA.x, gA.z, 0, 0); for (let i = 0; i < 200 && st().job !== 'done'; i++) q.step(30, 16.7); } }
    q.step(60, 16.7);
    out.afterTripJob = st().job;
    out.afterTripGoal = q.goal() ? [Math.round(q.goal().x), Math.round(q.goal().z)] : null;
    const pk = q.pickupTest();
    const s0p = st();
    const spots = (pk && pk.spots) || [];
    out.job0 = st().job;
    out.waiting = pk && pk.count;
    const gr = q.goal();
    let g0 = gr ? { x: gr.x, z: gr.z } : null;
    out.ringSource = gr ? 'goal(pickup)' : 'none';
    if (!g0 && spots.length) {
      const sp = spots.slice().sort((a, b) => Math.hypot(a.x - s0p.x, a.z - s0p.z) - Math.hypot(b.x - s0p.x, b.z - s0p.z))[0];
      g0 = { x: sp.x, z: sp.z }; out.ringSource = 'waiting-customer';
    }
    if (!g0) return out;
    out.goal = [Math.round(g0.x), Math.round(g0.z)];
    for (const dist of [28, 60]) {
      // حط العربية على مسافة dist من الحلقة، بزاوية عمودية، وسوق على طول +z
      const x = g0.x + dist, z = g0.z;  // عمودي على اتجاه الزبون
      q.teleport(x, z, 0, 0);
      q.step(6, 16.7);
      const s0 = st();
      const d0 = Math.hypot(g0.x - s0.x, g0.z - s0.z);
      key('ArrowUp', true);
      const trace = [];
      for (let i = 0; i < 3; i++) { q.step(3, 333); const s = st(); trace.push({ kmh: Math.round(Math.abs(s.speed) * 10) / 10, d: Math.round(Math.hypot(g0.x - s.x, g0.z - s.z) * 10) / 10, h: Math.round(s.heading * 100) / 100 }); }
      key('ArrowUp', false);
      const s1 = st();
      const d1 = Math.hypot(g0.x - s1.x, g0.z - s1.z);
      out.trials.push({ dist, d0: Math.round(d0 * 10) / 10, d1: Math.round(d1 * 10) / 10, closed: Math.round((d0 - d1) * 10) / 10, h0: Math.round(s0.heading * 100) / 100, h1: Math.round(s1.heading * 100) / 100, trace });
      q.teleport(-45, 82, 0, 0); q.step(10, 16.7);
    }
    return out;
  }).catch((e) => ({ error: String(e.message).slice(0, 100) }));
  console.log(JSON.stringify({ res, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
