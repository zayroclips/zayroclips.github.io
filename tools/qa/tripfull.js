'use strict';
/* qa4/tripfull.js — مشوار كامل آلي: يركّب زبون، يسوق لحد الوجهة بخطوة محاكاة، ويقيس الوقت/المسافة/الأجرة */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const TRIPS = Number(process.argv[3] || 1);
const KMH = Number(process.argv[4] || 60);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('#lobby'))).catch(() => false)) break; }
  await sleep(800);
  const pt = await p.evaluate(() => { const l = document.querySelector('#lobby [data-mode="play"]'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (pt) await p.mouse.click(pt.x, pt.y);
  await sleep(1200);
  const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(800); }
  const out = { build: null, trips: [], errs };
  out.build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  for (let n = 0; n < TRIPS; n++) {
    const res = await p.evaluate((KMH) => {
      const q = window.__qa;
      const hud = () => (document.body.innerText || '').replace(/\n+/g, ' | ');
      const num = (t, re) => { const m = t.match(re); return m ? Number(m[1]) : null; };
      const st = () => q.state();
      const r = { steps: [] };
      try {
        // 1) ركّب زبون: تليمبورت على أقرب مكان انتظار
        const t0 = q.pickupTest();
        const s0 = st();
        if (!t0 || !t0.spots || !t0.spots.length) { r.error = 'مفيش زباين مستنيين'; return r; }
        const sp = t0.spots.slice().sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
        q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7);
        r.boardedJob = st().job;
        const g0 = q.goal();
        r.pickup = { x: sp.x, z: sp.z };
        r.drop = g0 ? { x: g0.x, z: g0.z } : null;
        const h0 = hud();
        r.hud0 = h0.slice(0, 180);
        r.routeM = num(h0, /·\s*(\d+)\s*م/);
        r.allowedS = num(h0, /·\s*(\d+)\s*ث/);
        r.fareShown = num(h0, /العداد\s*(\d+)\s*ج/);
        if (!g0) { r.error = 'مفيش وجهة'; return r; }
        // 2) سوق لحد الوجهة: كل ثانية محاكاة = 16.7م على الخط المباشر (60 كم/س)
        let x = sp.x, z = sp.z, elapsed = 0, straight = 0;
        const MPS = KMH / 3.6;
        while (elapsed < 400) {
          const g = q.goal() || g0;
          const dx = g.x - x, dz = g.z - z, d = Math.hypot(dx, dz);
          if (d < 2) break;
          const stepM = Math.min(MPS, d);
          x += (dx / d) * stepM; z += (dz / d) * stepM; straight += stepM;
          const heading = Math.atan2(dx, dz);
          q.teleport(x, z, 0, heading);
          q.step(60, 16.7);
          elapsed += 1;
          const s = st();
          if (elapsed % 5 === 0 || elapsed < 3) r.steps.push({ t: elapsed, job: s.job, left: Math.round(Math.hypot(g.x - s.x, g.z - s.z)), m: s.meters, fare: s.fare });
          if (s.job !== 'drop') break;
        }
        const sEnd = st();
        r.elapsedS = elapsed;
        r.straightM = Math.round(straight);
        r.jobEnd = sEnd.job;
        r.meters = sEnd.meters;
        r.fare = sEnd.fare;
        r.money = sEnd.money;
        r.leftM = r.drop ? Math.round(Math.hypot(r.drop.x - sEnd.x, r.drop.z - sEnd.z)) : null;
        // 3) اقفل المشوار واستنى الكارت
        q.step(120, 16.7);
        const card = document.getElementById('ct4card');
        r.cardText = card ? (card.innerText || '').replace(/\n+/g, ' | ').slice(0, 240) : null;
        r.tip = r.cardText ? num(r.cardText, /بقشيش[^0-9]{0,8}(\d+)/) : null;
        r.rating = r.cardText ? num(r.cardText, /(\d(?:\.\d)?)\s*\/\s*5/) : null;
        const sAfter = st();
        r.jobAfter = sAfter.job; r.moneyAfter = sAfter.money;
      } catch (e) { r.error = String(e && e.message || e).slice(0, 120); }
      return r;
    }, KMH).catch((e) => ({ error: 'eval:' + String(e.message).slice(0, 100) }));
    out.trips.push(res);
  }
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
