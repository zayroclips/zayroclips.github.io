'use strict';
/* qa4/item3.js — لف زيادة: عدّاد >> مسافة الطريق، والمدفوع لازم يساوي البانل */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2]; const TAG = process.argv[3] || 'j3';
const KMH = Number(process.argv[4] || 35);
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
  await sleep(700);
  const res = await p.evaluate((KMH) => {
    const q = window.__qa, o = {};
    const wl = window.__ct4.waiting() || [];
    const s0 = q.state();
    const c0 = wl.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
    if (!c0) { o.error = 'مفيش زبون'; return o; }
    o.pick = c0.type; o.typeId = c0.typeId;
    window.__ct4.pax().choose(c0.id);
    const ch = ((window.__ct4.pax() || {}).list || [])[0] || {};
    o.panelFare = ch.fare; o.road = ch.road;
    q.teleport(c0.x, c0.z, 0, 0); q.step(140, 16.7);
    o.jobBoard = q.state().job; o.metersAtBoard = Math.round(q.state().meters);
    const g = q.goal(); if (!g) { o.error = 'مفيش وجهة'; return o; }
    o.dest = { x: Math.round(g.x), z: Math.round(g.z) };
    // لف زيادة: 3 نقاط بعيدة عن الوجهة
    const s1 = q.state();
    const wps = [[s1.x + 90, s1.z], [s1.x + 90, s1.z + 90], [s1.x, s1.z + 90]];
    for (const w of wps) {
      try { q.driveTo(w[0], w[1], KMH); for (let i = 0; i < 8; i++) q.step(1, 500); } catch (e) { o.driveErr = String(e.message).slice(0, 50); }
    }
    o.metersAfterDetour = Math.round(q.state().meters);
    o.speedAfterDetour = q.state().speed;
    // خلّص بالوجهة
    const g2 = q.goal();
    if (g2) { q.teleport(g2.x, g2.z, 0, 0); for (let i = 0; i < 200 && q.state().job !== 'done'; i++) q.step(1, 167); }
    q.step(60, 167);
    const cd = document.getElementById('ct4card');
    o.cardW = cd ? Math.round(cd.getBoundingClientRect().width) : 0;
    o.cardText = cd ? (cd.innerText || '').replace(/\n+/g, ' | ').slice(0, 240) : null;
    const txt = o.cardText || '';
    const mFare = txt.match(/الأجرة\s*\|?\s*(\d+)/) || txt.match(/(\d+)\s*ج\.م\s*\|?\s*الأجرة/);
    const mDist = txt.match(/المسافة\s*\|?\s*(\d+)/);
    o.cardFare = mFare ? Number(mFare[1]) : null;
    o.cardDist = mDist ? Number(mDist[1]) : null;
    o.metersEnd = Math.round(q.state().meters);
    o.job = q.state().job;
    o.expected = Math.round(20 + (ch.road || 0) * 0.045);
    o.diff = o.cardFare != null && o.panelFare != null ? o.cardFare - o.panelFare : null;
    return o;
  }, KMH).catch((e) => ({ error: 'eval ' + String(e.message).slice(0, 90) }));
  await sleep(300);
  await p.screenshot({ path: `/downloads/${TAG}-card.png` }).catch(() => {});
  console.log(JSON.stringify({ res, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
