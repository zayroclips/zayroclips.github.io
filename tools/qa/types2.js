'use strict';
/* qa4/types2.js — أجرة كل نوع على b216: البانل مقابل الكارت */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 90)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('[data-mode="play"]'))).catch(() => false)) break; }
  let ib = null;
  for (let i = 0; i < 45 && !ib; i++) { await sleep(400); ib = await p.evaluate(() => { const i2 = document.getElementById('intro'); if (!i2 || i2.getBoundingClientRect().width < 10) return null; const bt = [...i2.querySelectorAll('button')].find((x) => x.getBoundingClientRect().width > 10); if (!bt) return null; const r = bt.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null); }
  if (ib) await p.mouse.click(ib.x, ib.y).catch(() => {});
  await sleep(1500);
  const res = await p.evaluate(() => {
    const q = window.__qa, out = { build: q.state().build, trips: [] };
    const types = ['long', 'urgent', 'normal', 'family'];
    for (const tid of types) {
      const wl = (window.__ct4.waiting() || []).filter((x) => x.typeId === tid);
      if (!wl.length) { out.trips.push({ tid, error: 'مفيش زبون من النوع ده' }); continue; }
      const s0 = q.state();
      const c0 = wl.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
      window.__ct4.pax().choose(c0.id);
      const ch = ((window.__ct4.pax() || {}).list || [])[0] || {};
      const rec = { tid, type: c0.type, fareMul: c0.fareMul, panelFare: ch.fare, road: ch.road };
      q.teleport(c0.x, c0.z, 0, 0); q.step(140, 16.7);
      const g = q.goal();
      if (!g) { rec.error = 'مفيش وجهة'; out.trips.push(rec); continue; }
      q.teleport(g.x, g.z, 0, 0);
      for (let i = 0; i < 200 && q.state().job !== 'done'; i++) q.step(1, 167);
      q.step(60, 167);
      const cd = document.getElementById('ct4card');
      const t = cd ? (cd.innerText || '').replace(/\n+/g, ' | ') : '';
      rec.cardW = cd ? Math.round(cd.getBoundingClientRect().width) : 0;
      const mf = t.match(/الأجرة\s*\|?\s*(\d+)/), md = t.match(/المسافة\s*\|?\s*(\d+)/), mt = t.match(/البقشيش\s*\|?\s*(\d+)/);
      rec.cardFare = mf ? Number(mf[1]) : null; rec.cardDist = md ? Number(md[1]) : null; rec.tip = mt ? Number(mt[1]) : null;
      rec.expectRoad = Math.round((20 + (ch.road || 0) * 0.045));
      rec.expectWithType = Math.round((20 + (ch.road || 0) * 0.045) * (c0.fareMul || 1));
      rec.diffPanel = rec.cardFare != null ? rec.cardFare - ch.fare : null;
      out.trips.push(rec);
      // اقفل الكارت وجهّز للمشوار اللي بعده
      const bt = cd ? [...cd.querySelectorAll('button')].find((x) => /تمام/.test(x.textContent || '')) : null;
      if (bt) bt.click();
      for (let i = 0; i < 40; i++) q.step(1, 167);
    }
    return out;
  }).catch((e) => ({ error: 'eval ' + String(e.message).slice(0, 80) }));
  await p.screenshot({ path: '/downloads/b216types-card.png' }).catch(() => {});
  console.log(JSON.stringify({ res, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
