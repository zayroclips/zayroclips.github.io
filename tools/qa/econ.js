'use strict';
/* qa4/econ.js — مشاوير بأنواع محددة: الأجرة المدفوعة مقابل المتوقع + الكومبو كنسبة */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const TYPES = (process.argv[3] || 'normal,family').split(',');
const KMH = Number(process.argv[4] || 70);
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
  await sleep(1200);
  const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(800); }
  const out = { build: null, trips: [], errs };
  out.build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  for (const typeId of TYPES) {
    const r = await p.evaluate((typeId, KMH, process_detour) => {
      const q = window.__qa, o = {};
      const txt = () => (document.body.innerText || '').replace(/\n+/g, ' | ');
      const num = (re) => { const m = txt().match(re); return m ? Number(m[1]) : null; };
      try {
        const wl = (window.__ct4.waiting ? window.__ct4.waiting() : []) || [];
        const cand = wl.filter((x) => x.typeId === typeId);
        if (!cand.length) { o.error = 'مفيش زبون من النوع ' + typeId; return o; }
        const s0 = q.state();
        const c0 = cand.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
        o.type = c0.type; o.typeId = c0.typeId; o.fareMul = c0.fareMul;
        // اختر الزبون (pickup) وسجّل أجرة البانل
        try { window.__ct4.pax().choose(c0.id); } catch (e) {}
        const L = (window.__ct4.pax ? window.__ct4.pax().list : []) || [];
        const chosen = L.find((x) => x.kindId === typeId && Math.abs(x.dist - Math.hypot(c0.x - s0.x, c0.z - s0.z)) < 40);
        o.panelFare = chosen ? chosen.fare : null; o.road = chosen ? chosen.road : null;
        // اركب
        q.teleport(c0.x, c0.z, 0, 0); q.step(120, 16.7);
        o.money0 = q.state().money;
        o.job = q.state().job;
        const g = q.goal(); if (!g) { o.error = 'مفيش وجهة'; return o; }
        // لف ودوران اختياري قبل الوجهة
        if (process_detour) { const s0d = q.state(); q.driveTo(s0d.x + 60, s0d.z, KMH); for (let i = 0; i < 12; i++) q.step(1, 500); q.driveTo(s0d.x + 60, s0d.z + 60, KMH); for (let i = 0; i < 12; i++) q.step(1, 500); o.detourMeters = Math.round(q.state().meters); }
        // سوق بنقاط طريق
        let t = 0;
        while (t < 80) {
          const s = q.state(), gg = q.goal();
          if (!gg) break;
          if (s.job !== 'drop') break;
          if (Math.hypot(gg.x - s.x, gg.z - s.z) < 6) { o.reached = true; break; }
          const nm = (txt().split(' | ')[0] || '').trim();
          let st = null; try { const x = q.streetByName(nm); if (x) st = { axis: x.axis, c: x.c }; } catch (e) {}
          const snap = (v) => Math.round(v / 10) * 10;
          let tx = gg.x, tz = gg.z;
          if (st && st.axis === 'x') { if (Math.abs(s.x - snap(gg.x)) > 8) { tx = snap(gg.x); tz = st.c; } else { tx = snap(gg.x); tz = gg.z; } }
          else if (st && st.axis === 'z') { if (Math.abs(s.z - snap(gg.z)) > 8) { tx = st.c; tz = snap(gg.z); } else { tx = gg.x; tz = snap(gg.z); } }
          if (!isFinite(tx) || !isFinite(tz)) { tx = gg.x; tz = gg.z; }
          const dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz) || 1;
          q.driveTo(s.x + (dx / d) * Math.min(35, d), s.z + (dz / d) * Math.min(35, d), KMH);
          for (let i = 0; i < 6; i++) q.step(1, 167);
          t += 1;
        }
        o.driveSecs = t;
        try { q.stopDrive(); } catch (e) {}
        // اقفل: قرّب من مركز الحلقة بهدوء لحد ما المشوار يقفل
        for (let k = 0; k < 30; k++) {
          const s = q.state(), gg = q.goal();
          if (s.job !== 'drop') break;
          if (gg) q.driveTo(gg.x, gg.z, 10);
          q.step(1, 500);
        }
        try { q.stopDrive(); } catch (e) {}
        for (let k = 0; k < 20; k++) { q.step(1, 500); if (q.state().job !== 'drop') break; }
        q.step(80, 167);
        const card = document.getElementById('ct4card');
        o.card = card ? (card.innerText || '').replace(/\n+/g, ' | ').slice(0, 240) : null;
        const s1 = q.state();
        o.meters = Math.round(s1.meters); o.paid = s1.money; o.paidDelta = s1.money - (o.money0 || 0);
        const cf = o.card ? (o.card.match(/الأجرة \| (\d+)/) || [])[1] : null;
        const cb = o.card ? (o.card.match(/كومبو \| \+(\d+)/) || [])[1] : null;
        o.cardFare = cf ? Number(cf) : null; o.cardCombo = cb ? Number(cb) : null;
        o.expectFare = Math.round((20 + s1.meters * 0.045) * (o.fareMul || 1));
        o.comboPct = (o.cardCombo != null && o.cardFare) ? Math.round((o.cardCombo / o.cardFare) * 1000) / 10 : null;
      } catch (e) { o.error = String(e && e.message || e).slice(0, 140); }
      return o;
    }, typeId, KMH, process.env.DETOUR === '1').catch((e) => ({ error: 'eval:' + String(e.message).slice(0, 90) }));
    out.trips.push(r);
    await p.evaluate(() => { try { window.__qa.step(120, 333); } catch (e) {} }).catch(() => {});
    await sleep(300);
  }
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
