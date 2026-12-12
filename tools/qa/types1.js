'use strict';
/* qa4/types1.js <url> <typeId> — مشوار واحد نضيف لنوع واحد */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2]; const TID = process.argv[3];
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
    const q = window.__qa, o = { tid, build: q.state().build };
    const wl = (window.__ct4.waiting() || []).filter((x) => x.typeId === tid);
    if (!wl.length) { o.error = 'مفيش زبون'; return o; }
    const s0 = q.state();
    const c0 = wl.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
    const dCar = Math.hypot(c0.x - s0.x, c0.z - s0.z);
    window.__ct4.pax().choose(c0.id);
    const L = (window.__ct4.pax() || {}).list || [];
    const ch = L.find((x) => x.kindId === tid && Math.abs((x.dist || 0) - dCar) < 40) || L.find((x) => x.kindId === tid) || {};
    o.type = c0.type; o.fareMul = c0.fareMul; o.dCar = Math.round(dCar); o.matchKind = ch.kindId || null; o.distPanel = ch.dist; o.panelFare = ch.fare; o.road = ch.road;
    q.teleport(c0.x, c0.z, 0, 0); q.step(140, 16.7);
    const g = q.goal(); if (!g) { o.error = 'مفيش وجهة'; return o; }
    q.teleport(g.x, g.z, 0, 0);
    for (let i = 0; i < 200 && q.state().job !== 'done'; i++) q.step(1, 167);
    q.step(60, 167);
    const cd = document.getElementById('ct4card');
    const t = cd ? (cd.innerText || '').replace(/\n+/g, ' | ') : '';
    const md = t.match(/المسافة\s*\|?\s*(\d+)/);
    const mTip = t.match(/Tip\s*([\d.]+)/) || t.match(/البقشيش\s*\|?\s*([\d.]+)/);
    const mCombo = t.match(/Combo bonus\s*\+?([\d.]+)/) || t.match(/مكافأة\s*\+?([\d.]+)/);
    const mFareLine = t.match(/Fare\s*([\d.]+)/);
    const mBase = t.match(/الأجرة\s*\|?\s*([\d.]+)/);
    o.tip = mTip ? Number(mTip[1]) : null; o.combo = mCombo ? Number(mCombo[1]) : null;
    o.cardDist = md ? Number(md[1]) : null;
    o.fareLine = mFareLine ? Number(mFareLine[1]) : (mBase ? Number(mBase[1]) : null);
    o.cardText = t.slice(0, 190);
    const delta = q.state().money - o.moneyBefore;
    o.moneyDelta = delta;
    o.cardFare = +(delta - (o.tip || 0) - (o.combo || 0)).toFixed(3);
    o.expectNoType = Math.round(20 + (ch.road || 0) * 0.045);
    o.expectWithType = Math.round((20 + (ch.road || 0) * 0.045) * (c0.fareMul || 1));
    o.diff = o.cardFare != null ? o.cardFare - ch.fare : null;
    o.job = q.state().job;
    return o;
  }, TID).catch((e) => ({ error: 'eval ' + String(e.message).slice(0, 60) }));
  console.log(JSON.stringify({ r, errs }));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
