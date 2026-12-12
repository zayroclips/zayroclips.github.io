'use strict';
/* qa4/hooktrip4.js — مشوار كامل جوّه الصفحة في نداء واحد: driveTo + نقاط طريق + قفل المشوار وقراءة الكارت */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const KMH = Number(process.argv[3] || 60);
const WANT = process.argv[4] || '';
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
  const out = await p.evaluate((KMH, WANT) => {
    const q = window.__qa, o = { log: [] };
    const txt = () => (document.body.innerText || '').replace(/\n+/g, ' | ');
    const num = (re) => { const m = txt().match(re); return m ? Number(m[1]) : null; };
    try {
      o.build = q.state().build;
      const t0 = q.pickupTest(), s0 = q.state();
      const spots = (t0 && t0.spots) || [];
      if (!spots.length) { o.error = 'مفيش زباين'; return o; }
      let wl = []; try { wl = (window.__ct4 && window.__ct4.waiting) ? window.__ct4.waiting() : []; } catch (e) {}
      const typed = WANT ? spots.filter((x) => { const w = wl.find((y) => String(y.id) === String(x.id)) || wl.find((y) => Math.abs(y.x - x.x) < 0.6 && Math.abs(y.z - x.z) < 0.6); return w && w.typeId === WANT; }) : [];
      o.wlTypes = wl.map((y) => y.typeId);
      const far = (typed.length ? typed : spots).filter((x) => Math.hypot(x.x - 67.5, x.z - 90) > 70);
      const pool = far.length ? far : spots;
      o.avoidPoint = far.length > 0;
      let sp = pool.slice().sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
      if (WANT) { const cand = wl.filter((y) => y.typeId === WANT && y.visible !== false); if (cand.length) { const c = cand.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0]; sp = { x: c.x, z: c.z, id: c.id }; o.pickedFromWaiting = true; o.type = c.type; o.typeId = c.typeId; o.fareMul = c.fareMul; } }
      q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7);
      o.pickup = [Math.round(sp.x), Math.round(sp.z)];
      o.type = (txt().match(/عادي|عيلة|بعيد|مستعجل/) || [])[0] || null;
      if (!o.typeId) { try { const w = (window.__ct4 && window.__ct4.waiting) ? window.__ct4.waiting() : []; const near = w.slice().sort((a, b) => Math.hypot(a.x - sp.x, a.z - sp.z) - Math.hypot(b.x - sp.x, b.z - sp.z))[0]; if (near) { o.type = near.type; o.typeId = near.typeId; o.fareMul = near.fareMul; } } catch (e) {} }
      o.hud0 = txt().slice(0, 160);
      o.routeM = num(/·\s*(\d+)\s*م/); o.allowedS = num(/·\s*(\d+)\s*ث/);
      o.job0 = q.state().job;
      const g0 = q.goal(); if (!g0) { o.error = 'مفيش وجهة'; return o; }
      o.drop = [Math.round(g0.x), Math.round(g0.z)];
      let t = 0, lastNear = null;
      while (t < 400) {
        const s = q.state(), g = q.goal();
        if (!g) break;
        if (s.job !== 'drop') { o.endJob = s.job; break; }
        const left = Math.hypot(g.x - s.x, g.z - s.z);
        if (left < 7) { o.reached = true; break; }
        const name = (txt().split(' | ')[0] || '').trim();
        let st = null; try { const x = q.streetByName(name); if (x) st = { axis: x.axis, c: x.c }; } catch (e) {}
        const snap = (v) => Math.round(v / 10) * 10;
        let tx = g.x, tz = g.z;
        if (st && st.axis === 'x') { if (Math.abs(s.x - snap(g.x)) > 8) { tx = snap(g.x); tz = st.c; } else { tx = snap(g.x); tz = g.z; } }
        else if (st && st.axis === 'z') { if (Math.abs(s.z - snap(g.z)) > 8) { tx = st.c; tz = snap(g.z); } else { tx = g.x; tz = snap(g.z); } }
        const dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz) || 1;
        const nx = s.x + (dx / d) * Math.min(35, d), nz = s.z + (dz / d) * Math.min(35, d);
        if (!lastNear || Math.hypot(nx - lastNear[0], nz - lastNear[1]) > 4) { q.driveTo(nx, nz, KMH); lastNear = [nx, nz]; }
        for (let i = 0; i < 2; i++) q.step(1, 500);
        t += 1;
        if (t % 4 === 0) o.log.push({ t, kmh: Math.round(Math.abs(s.speed) * 10) / 10, left: Math.round(left), m: Math.round(s.meters), sec: num(/·\s*(\d+)\s*ث/) });
        if (Math.abs(s.speed) < 1.5) { q.driveTo(nx, nz, KMH); }
      }
      o.driveSecs = t;
      try { q.stopDrive(); } catch (e) {}
      // اقفل المشوار
      for (let k = 0; k < 60; k++) { q.step(1, 167); if (q.state().job !== 'drop') { o.closedJob = q.state().job; break; } }
      q.step(120, 167);
      const s1 = q.state(); const card = document.getElementById('ct4card');
      o.meters = Math.round(s1.meters); o.fare = s1.fare; o.money = s1.money; o.jobAfter = s1.job;
      o.card = card ? (card.innerText || '').replace(/\n+/g, ' | ').slice(0, 260) : null;
      o.hudEnd = txt().slice(0, 160);
      let stalls = null; try { stalls = window.__ct4 && window.__ct4.stalls ? window.__ct4.stalls() : null; } catch (e) {}
      o.stalls = stalls;
    } catch (e) { o.error = String(e && e.message || e).slice(0, 140); }
    return o;
  }, KMH, WANT).catch((e) => ({ error: 'eval:' + String(e.message).slice(0, 100) }));
  console.log(JSON.stringify({ kmh: KMH, out, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
