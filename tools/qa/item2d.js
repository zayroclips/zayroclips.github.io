'use strict';
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2]; const TAG = process.argv[3] || 'j2c';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const navs = []; p.on('framenavigated', (f) => { if (f === p.mainFrame()) navs.push(f.url().slice(0, 60)); }); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 100)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('[data-mode="play"]'))).catch(() => false)) break; }
  let ib = null;
  for (let i = 0; i < 45 && !ib; i++) { await sleep(400); ib = await p.evaluate(() => { const i2 = document.getElementById('intro'); if (!i2 || i2.getBoundingClientRect().width < 10) return null; const bt = [...i2.querySelectorAll('button')].find((x) => x.getBoundingClientRect().width > 10); if (!bt) return null; const r = bt.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null); }
  if (ib) await p.mouse.click(ib.x, ib.y).catch(() => {});
  await sleep(600);
  const trip = await p.evaluate(() => {
    const q = window.__qa, o = {};
    const wl = window.__ct4.waiting() || [];
    const s0 = q.state();
    const c0 = wl.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
    if (!c0) { o.error = 'مفيش زبون'; return o; }
    o.pick = c0.type;
    window.__ct4.pax().choose(c0.id);
    const L = (window.__ct4.pax() || {}).list || []; const ch = L[0] || {};
    o.panelFare = ch.fare; o.road = ch.road;
    q.teleport(c0.x, c0.z, 0, 0); q.step(140, 16.7);
    const g = q.goal(); if (!g) { o.error = 'مفيش وجهة'; return o; }
    q.teleport(g.x, g.z, 0, 0);
    for (let i = 0; i < 150 && q.state().job !== 'done'; i++) q.step(1, 167);
    q.step(60, 167);
    const cd = document.getElementById('ct4card');
    o.job = q.state().job; o.cardW = cd ? Math.round(cd.getBoundingClientRect().width) : 0;
    o.cardText = cd ? (cd.innerText || '').replace(/\n+/g, ' | ').slice(0, 140) : null;
    return o;
  }).catch((e) => ({ error: 'eval ' + String(e.message).slice(0, 60) }));
  const ok = await p.evaluate(() => { const c = document.getElementById('ct4card'); if (!c) return null; const bt = [...c.querySelectorAll('button')].find((x) => /تمام/.test(x.textContent || '')); if (!bt) return null; const r = bt.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ok) await p.mouse.click(ok.x, ok.y).catch(() => {});
  await sleep(900);
  await p.screenshot({ path: `/downloads/${TAG}-after2.png` }).catch(() => {});
  const st = await p.evaluate(() => {
    const q = window.__qa; const pn = document.getElementById('paxPanel');
    const vis = pn ? [...pn.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 30 && r.height > 10; }).length : 0;
    const cd = document.getElementById('ct4card'); const it = document.getElementById('intro');
    return { job: q.state().job, goal: !!q.goal(), card: cd ? Math.round(cd.getBoundingClientRect().width) : 0, intro: it ? Math.round(it.getBoundingClientRect().width) : 0, visEls: vis, txt: pn ? (pn.innerText || '').replace(/\n+/g, ' | ').slice(0, 180) : '' };
  }).catch((e) => ({ err: String(e.message).slice(0, 60) }));
  console.log(JSON.stringify({ trip, ok: !!ok, after: st, navs, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
