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
  for (let i = 0; i < 100; i++) { await sleep(250); if (await p.evaluate(() => !!(window.__qa && document.querySelector('[data-mode="play"]'))).catch(() => false)) break; }
  let ib = null;
  for (let i = 0; i < 40 && !ib; i++) { await sleep(300); ib = await p.evaluate(() => { const i2 = document.getElementById('intro'); if (!i2 || i2.getBoundingClientRect().width < 10) return null; const bt = [...i2.querySelectorAll('button')].find((x) => x.getBoundingClientRect().width > 10); if (!bt) return null; const r = bt.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null); }
  if (ib) await p.mouse.click(ib.x, ib.y).catch(() => {});
  await sleep(900);
  const t = await p.evaluate(() => {
    const q = window.__qa, c4 = window.__ct4, o = { build: q.state().build };
    const wl = c4.waiting() || [], s0 = q.state();
    const c0 = wl.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
    if (!c0) { o.error = 'مفيش زبون'; return o; }
    c4.pax().choose(c0.id);
    o.panelFare = (((c4.pax() || {}).list || [])[0] || {}).fare;
    q.teleport(c0.x, c0.z, 0, 0); q.step(140, 16.7);
    const g = q.goal();
    if (g) { q.teleport(g.x, g.z, 0, 0); for (let i = 0; i < 200 && q.state().job !== 'done'; i++) q.step(1, 167); }
    o.jobAtDone = q.state().job;
    o.ids = [...document.querySelectorAll('[id]')].map((e) => e.id).filter((x) => /card|result|trip|fare|panel/i.test(x));
    o.body = (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 400);
    const cd = document.getElementById('ct4card');
    o.cardW = cd ? Math.round(cd.getBoundingClientRect().width) : 0;
    return o;
  }).catch((e) => ({ error: 'eval ' + String(e.message).slice(0, 60) }));
  await p.screenshot({ path: '/downloads/b233-en-diag.png' }).catch(() => {});
  await sleep(1200);
  const later = await p.evaluate(() => { const cd = document.getElementById('ct4card'); return { job: window.__qa.state().job, cardW: cd ? Math.round(cd.getBoundingClientRect().width) : 0, body: (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 400) }; }).catch(() => null);
  await p.screenshot({ path: '/downloads/b233-en-diag2.png' }).catch(() => {});
  console.log(JSON.stringify({ t, later, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
