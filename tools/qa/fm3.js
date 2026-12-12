'use strict';
/* qa4/fm3.js — fareMul من __ct4.jobState + دفع تصليح فعلي من __ct4.eco */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2]; const TID = process.argv[3] || 'long';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 80)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(250); if (await p.evaluate(() => !!(window.__qa && document.querySelector('[data-mode="play"]'))).catch(() => false)) break; }
  let ib = null;
  for (let i = 0; i < 40 && !ib; i++) { await sleep(300); ib = await p.evaluate(() => { const i2 = document.getElementById('intro'); if (!i2 || i2.getBoundingClientRect().width < 10) return null; const bt = [...i2.querySelectorAll('button')].find((x) => x.getBoundingClientRect().width > 10); if (!bt) return null; const r = bt.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null); }
  if (ib) await p.mouse.click(ib.x, ib.y).catch(() => {});
  await sleep(900);
  const r = await p.evaluate((tid) => {
    const q = window.__qa, c4 = window.__ct4, o = { tid, build: q.state().build };
    const wl = (c4.waiting() || []).filter((x) => x.typeId === tid);
    if (!wl.length) { o.error = 'مفيش زبون'; return o; }
    const s0 = q.state();
    const d2 = Math.hypot(wl[0].x - s0.x, wl[0].z - s0.z);
    const c0 = wl.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
    c4.pax().choose(c0.id);
    const L = (c4.pax() || {}).list || [];
    const ch = L.find((x) => x.kindId === tid && Math.abs((x.dist || 0) - d2) < 40) || {};
    o.panelFare = ch.fare; o.road = ch.road;
    o.jsAfterChoose = c4.jobState ? c4.jobState() : null;
    q.teleport(c0.x, c0.z, 0, 0); q.step(140, 16.7);
    o.jsAtBoard = c4.jobState ? c4.jobState() : null;
    const g = q.goal();
    if (g) { q.teleport(g.x, g.z, 0, 0); for (let i = 0; i < 200 && q.state().job !== 'done'; i++) q.step(1, 167); }
    o.jsAtDone = c4.jobState ? c4.jobState() : null;
    q.step(60, 167);
    const cd = document.getElementById('ct4card');
    const t = cd ? (cd.innerText || '').replace(/\n+/g, ' | ') : '';
    const mf = t.match(/الأجرة\s*\|?\s*(\d+)/);
    o.cardFare = mf ? Number(mf[1]) : null;
    const bt = cd ? [...cd.querySelectorAll('button')].find((x) => /تمام/.test(x.textContent || '')) : null;
    if (bt) bt.click();
    for (let i = 0; i < 40; i++) q.step(1, 167);
    o.jsAfterCard = c4.jobState ? c4.jobState() : null;
    // تصليح فعلي
    const eco = c4.eco;
    o.ecoKeys = eco ? Object.keys(eco) : null;
    if (eco && eco.qaSet) {
      eco.qaSet({ dmg: 0.4, money: 200 });
      o.beforeRepair = { dmg: q.state().dmg, money: q.state().money, fare: q.state().fare };
      o.stationInfo = eco.stationInfo ? eco.stationInfo() : null;
      const res = eco.repair ? eco.repair() : null;
      o.repairReturn = res;
      o.afterRepair = { dmg: q.state().dmg, money: q.state().money, fare: q.state().fare };
      o.expectedRepair = Math.round((q.state().fare || 0) * 0.5 * 0.4);
    }
    return o;
  }, TID).catch((e) => ({ error: 'eval ' + String(e.message).slice(0, 70) }));
  await p.screenshot({ path: '/downloads/b219-fm3.png' }).catch(() => {});
  console.log(JSON.stringify({ r, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
