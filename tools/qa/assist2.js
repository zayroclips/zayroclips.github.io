'use strict';
/* qa4/assist2.js — مساعدة الاقتراب: نمر جنب دايرة الـpickup ونشوف هل الـheading بيلف ناحيتها */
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
  const out = await p.evaluate(() => {
    const q = window.__qa, o = { trials: [] };
    const txt = () => (document.body.innerText || '').replace(/\n+/g, ' | ');
    try {
      o.build = q.state().build;
      // مشوار سريع عشان تبدأ مهمة pickup جديدة
      const t0 = q.pickupTest(), s0 = q.state();
      const sp = ((t0 && t0.spots) || []).slice().sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
      if (!sp) { o.error = 'مفيش زباين'; return o; }
      q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7);
      const g1 = q.goal(); if (g1) { q.driveTo(g1.x, g1.z, 60); for (let i = 0; i < 60; i++) { q.step(1, 167); if (q.state().job !== 'drop') break; } }
      for (let i = 0; i < 40; i++) { q.step(1, 167); if (q.state().job === 'pickup') break; }
      o.jobNow = q.state().job;
      const ring = q.goal();
      o.ring = ring ? [Math.round(ring.x), Math.round(ring.z)] : null;
      if (!ring) { o.hud = txt().slice(0, 140); return o; }
      const name = (txt().split(' | ')[0] || '').trim();
      let st = null; try { const x = q.streetByName(name); if (x) st = { axis: x.axis, c: x.c }; } catch (e) {}
      o.street = st;
      const lane = st ? st.c : Math.round(ring.z);
      for (const dist of [28, 60]) {
        // على الشارع، بعيد عن الدايرة بـdist على المحور، ومزحلق 8م جانبًا
        const x = ring.x + dist, z = lane + 8;
        q.teleport(x, z, 0, 0);
        q.step(6, 16.7);
        const sA = q.state();
        const dA = Math.hypot(ring.x - sA.x, ring.z - sA.z);
        // امشي في خط مستقيم بعيد عن الدايرة (نفس الاتجاه، بدون تصحيح ناحيتها)
        q.driveTo(x + 40, z, 20);
        const tr = [];
        for (let i = 0; i < 4; i++) { for (let j = 0; j < 2; j++) q.step(1, 500); const s = q.state(); tr.push({ d: Math.round(Math.hypot(ring.x - s.x, ring.z - s.z) * 10) / 10, h: Math.round(s.heading * 100) / 100, v: Math.round(Math.abs(s.speed) * 10) / 10 }); }
        q.stopDrive();
        const sB = q.state();
        o.trials.push({ dist, dA: Math.round(dA * 10) / 10, dB: Math.round(Math.hypot(ring.x - sB.x, ring.z - sB.z) * 10) / 10, hA: Math.round(sA.heading * 100) / 100, hB: Math.round(sB.heading * 100) / 100, tr });
      }
    } catch (e) { o.error = String(e && e.message || e).slice(0, 140); }
    return o;
  }).catch((e) => ({ error: 'eval:' + String(e.message).slice(0, 100) }));
  console.log(JSON.stringify({ out, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
