'use strict';
/* qa4/tripl2.js — مشوار كامل على مسار L (شبكة شوارع) بسرعة محددة، بخطوة محاكاة رخيصة */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const KMH = Number(process.argv[3] || 12);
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
  const res = await p.evaluate((KMH) => {
    const q = window.__qa, hud = () => (document.body.innerText || '').replace(/\n+/g, ' | ');
    const num = (t, re) => { const m = t.match(re); return m ? Number(m[1]) : null; };
    const r = { steps: [], kmh: KMH };
    try {
      // 0) هل الـodometer بيسجّل مع الفيزيا الحقيقية؟
      const m0 = q.state().meters; q.speedTest(); const m1 = q.state().meters;
      r.odometer = { before: m0, after: m1, delta: Math.round((m1 - m0) * 10) / 10 };
      // 1) ركّب زبون
      const t0 = q.pickupTest(), s0 = q.state();
      if (!t0 || !t0.spots || !t0.spots.length) { r.error = 'مفيش زباين'; return r; }
      const sp = t0.spots.slice().sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
      q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7);
      r.boardedJob = q.state().job;
      const g0 = q.goal();
      if (!g0) { r.error = 'مفيش وجهة'; return r; }
      const h0 = hud();
      r.hud0 = h0.slice(0, 170);
      r.routeM = num(h0, /·\s*(\d+)\s*م/); r.allowedS = num(h0, /·\s*(\d+)\s*ث/);
      r.pickup = { x: Math.round(sp.x), z: Math.round(sp.z) }; r.drop = { x: Math.round(g0.x), z: Math.round(g0.z) };
      r.legs = Math.round(Math.abs(g0.x - sp.x) + Math.abs(g0.z - sp.z));
      // 2) مسار L: الأول x بعدين z
      const MPS = KMH / 3.6; let x = sp.x, z = sp.z, t = 0, travelled = 0;
      while (t < 600) {
        const g = q.goal() || g0;
        let dx = g.x - x, dz = g.z - z;
        let mx = 0, mz = 0;
        if (Math.abs(dx) > 1.5) mx = Math.sign(dx) * Math.min(MPS, Math.abs(dx));
        else if (Math.abs(dz) > 1.5) mz = Math.sign(dz) * Math.min(MPS, Math.abs(dz));
        else break;
        x += mx; z += mz; travelled += Math.abs(mx) + Math.abs(mz);
        q.teleport(x, z, 0, mx !== 0 ? Math.atan2(mx, 0) : Math.atan2(0, mz));
        q.step(6, 167); t += 1;
        const s = q.state();
        if (t % 10 === 0 || t < 3) r.steps.push({ t, job: s.job, left: Math.round(Math.hypot(g.x - s.x, g.z - s.z)), kmh: Math.round(Math.abs(s.speed) * 10) / 10 });
        if (s.job !== 'drop') break;
      }
      const sE = q.state();
      r.elapsedS = t; r.pathM = Math.round(travelled); r.jobEnd = sE.job;
      r.leftM = r.drop ? Math.round(Math.hypot(r.drop.x - sE.x, r.drop.z - sE.z)) : null;
      r.fare = sE.fare; r.money = sE.money;
      r.hudEnd = hud().slice(0, 170);
      q.step(180, 167);
      const card = document.getElementById('ct4card');
      r.cardText = card ? (card.innerText || '').replace(/\n+/g, ' | ').slice(0, 240) : null;
      r.tip = r.cardText ? num(r.cardText, /بقشيش[^0-9]{0,8}(\d+)/) : null;
      r.grade = r.cardText ? (r.cardText.match(/\|\s*([A-F])\s*\|/) || [])[1] || null : null;
      const sA = q.state(); r.jobAfter = sA.job; r.moneyAfter = sA.money;
    } catch (e) { r.error = String(e && e.message || e).slice(0, 130); }
    return r;
  }, KMH).catch((e) => ({ error: 'eval:' + String(e.message).slice(0, 100) }));
  console.log(JSON.stringify({ build: await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } }).catch(() => null), res, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
