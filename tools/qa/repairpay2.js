'use strict';
/* qa4/repairpay2.js — خبّط لحد dmg>0، روح محطة، دوس «تصليح» واقرأ المدفوع */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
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
  await sleep(800);
  const trip = await p.evaluate(() => {
    const q = window.__qa, o = { build: q.state().build };
    const wl = window.__ct4.waiting() || [], s0 = q.state();
    const c0 = wl.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
    if (c0) {
      window.__ct4.pax().choose(c0.id);
      const ch = ((window.__ct4.pax() || {}).list || [])[0] || {};
      o.panelFare = ch.fare;
      q.teleport(c0.x, c0.z, 0, 0); q.step(140, 16.7);
      const g = q.goal();
      if (g) { q.teleport(g.x, g.z, 0, 0); for (let i = 0; i < 200 && q.state().job !== 'done'; i++) q.step(1, 167); }
      q.step(60, 167);
      const cd = document.getElementById('ct4card');
      const t = cd ? (cd.innerText || '').replace(/\n+/g, ' | ') : '';
      const mf = t.match(/الأجرة\s*\|?\s*(\d+)/);
      o.cardFare = mf ? Number(mf[1]) : null;
      const bt = cd ? [...cd.querySelectorAll('button')].find((x) => /تمام/.test(x.textContent || '')) : null;
      if (bt) bt.click();
      for (let i = 0; i < 40; i++) q.step(1, 167);
    }
    o.fareLive = q.state().fare; o.dmg = q.state().dmg; o.money = q.state().money;
    return o;
  }).catch((e) => ({ error: 'eval ' + String(e.message).slice(0, 60) }));
  // خبّط العربية لو nضيفة
  let dmg = trip.dmg || 0;
  if (dmg < 0.05) {
    await p.keyboard.down('KeyW');
    for (let i = 0; i < 14 && dmg < 0.08; i++) { await sleep(700); dmg = await p.evaluate(() => window.__qa.state().dmg).catch(() => dmg); }
    await p.keyboard.up('KeyW');
    await p.keyboard.down('KeyS'); await sleep(600); await p.keyboard.up('KeyS');
  }
  const atStation = await p.evaluate(() => {
    const q = window.__qa; const st = (q.stations() || [])[0];
    if (!st) return { error: 'مفيش محطة' };
    q.teleport(st.x + 3, st.z, 0, 0); q.step(60, 16.7);
    const info = q.stationInfo ? q.stationInfo() : null;
    return { st, info, dmg: q.state().dmg, money: q.state().money, fare: q.state().fare };
  }).catch((e) => ({ error: String(e.message).slice(0, 60) }));
  await sleep(600);
  const btn = await p.evaluate(() => {
    const cands = [...document.querySelectorAll('button,[role="button"],div')].filter((e) => /تصليح/.test(e.textContent || '') && (e.textContent || '').length < 40);
    const el = cands.map((e) => { const r = e.getBoundingClientRect(); return { e, r }; }).filter((x) => x.r.width > 10).sort((a, b) => a.r.width - b.r.width)[0];
    if (!el) return { found: false };
    return { found: true, t: (el.e.textContent || '').trim().slice(0, 40), x: el.r.x + el.r.width / 2, y: el.r.y + el.r.height / 2, w: Math.round(el.r.width) };
  }).catch(() => null);
  if (btn && btn.found) await p.mouse.click(btn.x, btn.y).catch(() => {});
  await sleep(1200);
  const after = await p.evaluate(() => { const s = window.__qa.state(); return { dmg: s.dmg, money: s.money, fare: s.fare }; }).catch(() => null);
  await p.screenshot({ path: '/downloads/b219repair.png' }).catch(() => {});
  console.log(JSON.stringify({ trip, dmgAfterCrash: dmg, atStation, btn, after, errs }));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
