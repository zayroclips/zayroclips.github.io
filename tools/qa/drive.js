'use strict';
/* qa4/drive.js — مشوار كامل بسواقة حقيقية (مفاتيح + step) على مسار الوجهة */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const TARGET_KMH = Number(process.argv[3] || 0); // 0 = دوس بنزين على الآخر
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
  const res = await p.evaluate((TARGET_KMH) => {
    const q = window.__qa, hud = () => (document.body.innerText || '').replace(/\n+/g, ' | ');
    const num = (t, re) => { const m = t.match(re); return m ? Number(m[1]) : null; };
    const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
    const r = { steps: [], targetKmh: TARGET_KMH };
    try {
      const t0 = q.pickupTest(), s0 = q.state();
      if (!t0 || !t0.spots || !t0.spots.length) { r.error = 'مفيش زباين'; return r; }
      const sp = t0.spots.slice().sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
      q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7);
      r.boardedJob = q.state().job;
      const g0 = q.goal(); if (!g0) { r.error = 'مفيش وجهة'; return r; }
      const h0 = hud(); r.hud0 = h0.slice(0, 170);
      r.routeM = num(h0, /·\s*(\d+)\s*م/); r.allowedS = num(h0, /·\s*(\d+)\s*ث/);
      r.pickup = { x: Math.round(sp.x), z: Math.round(sp.z) }; r.drop = { x: Math.round(g0.x), z: Math.round(g0.z) };
      const mStart = q.state().meters;
      let sign = 1, bestD = 1e9, worsen = 0, steer = 0;
      key('ArrowUp', true);
      let t = 0;
      const CAP = Math.min((r.allowedS || 200) + 25, 260);
      while (t < CAP) {
        const s = q.state(); const g = q.goal() || g0;
        const d = Math.hypot(g.x - s.x, g.z - s.z);
        if (d > bestD + 6) worsen++; else if (d < bestD - 3) { bestD = d; worsen = Math.max(0, worsen - 1); }
        if (worsen > 4 && t > 6) { sign = -sign; worsen = 0; bestD = d; }
        const tgt = Math.atan2(g.x - s.x, g.z - s.z);
        let err = tgt - s.heading; while (err > Math.PI) err -= 2 * Math.PI; while (err < -Math.PI) err += 2 * Math.PI;
        const want = Math.abs(err) < 0.06 ? 0 : (err > 0 ? 1 * sign : -1 * sign);
        if (want !== steer) {
          if (steer === 1) key('ArrowLeft', false); if (steer === -1) key('ArrowRight', false);
          if (want === 1) key('ArrowLeft', true); if (want === -1) key('ArrowRight', true);
          steer = want;
        }
        if (TARGET_KMH > 0) { const v = Math.abs(s.speed); if (v > TARGET_KMH + 3) key('ArrowUp', false); else if (v < TARGET_KMH - 3) key('ArrowUp', true); }
        q.step(3, 333); t += 1;
        const s2 = q.state();
        if (t % 5 === 0 || t < 3) r.steps.push({ t, job: s2.job, kmh: Math.round(Math.abs(s2.speed) * 10) / 10, left: Math.round(Math.hypot(g.x - s2.x, g.z - s2.z)), m: Math.round(s2.meters) });
        if (s2.job !== 'drop') break;
      }
      key('ArrowUp', false); key('ArrowLeft', false); key('ArrowRight', false);
      const sE = q.state();
      r.elapsedS = t; r.jobEnd = sE.job; r.meters = Math.round(sE.meters - mStart);
      r.leftM = r.drop ? Math.round(Math.hypot(r.drop.x - sE.x, r.drop.z - sE.z)) : null;
      r.fare = sE.fare; r.money = sE.money; r.hudEnd = hud().slice(0, 170);
      q.step(180, 167);
      const card = document.getElementById('ct4card');
      r.cardText = card ? (card.innerText || '').replace(/\n+/g, ' | ').slice(0, 260) : null;
      const sA = q.state(); r.jobAfter = sA.job; r.moneyAfter = sA.money;
    } catch (e) { r.error = String(e && e.message || e).slice(0, 130); }
    return r;
  }, TARGET_KMH).catch((e) => ({ error: 'eval:' + String(e.message).slice(0, 100) }));
  console.log(JSON.stringify({ build: await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } }).catch(() => null), res, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
