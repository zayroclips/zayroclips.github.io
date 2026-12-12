'use strict';
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2]; const TAG = process.argv[3] || 'j2e';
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
  await sleep(600);
  const res = await p.evaluate(() => {
    const q = window.__qa, o = { log: [] };
    const wl = window.__ct4.waiting() || [];
    const s0 = q.state();
    const c0 = wl.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
    if (!c0) { o.error = 'مفيش زبون'; return o; }
    o.pick = c0.type;
    window.__ct4.pax().choose(c0.id);
    const ch = ((window.__ct4.pax() || {}).list || [])[0] || {};
    o.panelFare = ch.fare; o.road = ch.road;
    q.teleport(c0.x, c0.z, 0, 0); q.step(140, 16.7);
    const g = q.goal(); if (!g) { o.error = 'مفيش وجهة'; return o; }
    q.teleport(g.x, g.z, 0, 0);
    for (let i = 0; i < 150 && q.state().job !== 'done'; i++) q.step(1, 167);
    q.step(60, 167);
    const cd = document.getElementById('ct4card');
    o.cardBefore = cd ? Math.round(cd.getBoundingClientRect().width) : 0;
    o.cardText = cd ? (cd.innerText || '').replace(/\n+/g, ' | ').slice(0, 120) : null;
    const bt = cd ? [...cd.querySelectorAll('button')].find((x) => /تمام/.test(x.textContent || '')) : null;
    o.btnFound = !!bt;
    if (bt) bt.click();
    const pn = () => document.getElementById('paxPanel');
    for (let i = 0; i < 60; i++) {
      q.step(1, 167);
      if (i % 6 === 0 || i === 59) {
        const c2 = document.getElementById('ct4card'); const p2 = pn();
        o.log.push({ i, job: q.state().job, goal: !!q.goal(), card: c2 ? Math.round(c2.getBoundingClientRect().width) : 0, paxTxt: p2 ? (p2.innerText || '').replace(/\n+/g, ' | ').slice(0, 80) : '', waiting: (window.__ct4.waiting() || []).length });
      }
    }
    return o;
  }).catch((e) => ({ error: 'eval ' + String(e.message).slice(0, 80) }));
  await sleep(400);
  await p.screenshot({ path: `/downloads/${TAG}-after.png` }).catch(() => {});
  console.log(JSON.stringify({ res, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
