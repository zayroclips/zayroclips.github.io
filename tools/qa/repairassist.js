'use strict';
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
  await sleep(1200);
  const res = await p.evaluate(() => {
    const q = window.__qa, o = {};
    o.assistDefault = window.__ct4.assistOn();
    o.assistFalse = window.__ct4.assistOn(false);
    o.assistAfterFalse = window.__ct4.assistOn();
    o.assistTrue = window.__ct4.assistOn(true);
    // مشوار سريع عشان fare > 0
    const wl = window.__ct4.waiting() || [], s0 = q.state();
    const c0 = wl.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
    if (c0) {
      window.__ct4.pax().choose(c0.id);
      q.teleport(c0.x, c0.z, 0, 0); q.step(140, 16.7);
      const g = q.goal();
      if (g) { q.teleport(g.x, g.z, 0, 0); for (let i = 0; i < 200 && q.state().job !== 'done'; i++) q.step(1, 167); }
      q.step(60, 167);
      const cd = document.getElementById('ct4card');
      const bt = cd ? [...cd.querySelectorAll('button')].find((x) => /تمام/.test(x.textContent || '')) : null;
      if (bt) bt.click();
      for (let i = 0; i < 40; i++) q.step(1, 167);
    }
    o.fare = q.state().fare; o.dmg = q.state().dmg;
    try {
      const st = q.stations();
      o.stationsType = typeof st;
      o.stations = Array.isArray(st) ? st.map((x) => ({ keys: Object.keys(x), cost: x.cost, repairCost: x.repairCost })).slice(0, 3) : String(st).slice(0, 200);
    } catch (e) { o.stationsErr = String(e.message).slice(0, 80); }
    try { o.stationProbe2 = q.stationProbe(); } catch (e) { o.stationProbe2 = 'err'; }
    return o;
  }).catch((e) => ({ error: 'eval ' + String(e.message).slice(0, 80) }));
  console.log(JSON.stringify({ res, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
