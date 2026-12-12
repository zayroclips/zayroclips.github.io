'use strict';
/* qa4/langen.js — ?lang=en: كارت النتيجة + المحطة + الجراج */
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
  const introTxt = await p.evaluate(() => { const i2 = document.getElementById('intro'); return i2 ? (i2.innerText || '').replace(/\n+/g, ' | ').slice(0, 160) : null; }).catch(() => null);
  let ib = null;
  for (let i = 0; i < 40 && !ib; i++) { await sleep(300); ib = await p.evaluate(() => { const i2 = document.getElementById('intro'); if (!i2 || i2.getBoundingClientRect().width < 10) return null; const bt = [...i2.querySelectorAll('button')].find((x) => x.getBoundingClientRect().width > 10); if (!bt) return null; const r = bt.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null); }
  if (ib) await p.mouse.click(ib.x, ib.y).catch(() => {});
  await sleep(900);
  const r = await p.evaluate(() => {
    const q = window.__qa, c4 = window.__ct4, o = { build: q.state().build, lang: new URLSearchParams(location.search).get('lang') };
    o.garageType = typeof c4.garageOpen;
    const wl = c4.waiting() || [], s0 = q.state();
    const c0 = wl.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
    if (c0) {
      c4.pax().choose(c0.id);
      q.teleport(c0.x, c0.z, 0, 0); q.step(140, 16.7);
      const g = q.goal();
      if (g) { q.teleport(g.x, g.z, 0, 0); for (let i = 0; i < 200 && q.state().job !== 'done'; i++) q.step(1, 167); }
      q.step(60, 167);
      const cd = document.getElementById('ct4card');
      o.card = cd ? (cd.innerText || '').replace(/\n+/g, ' | ').slice(0, 320) : null;
      o.cardBtns = cd ? [...cd.querySelectorAll('button')].map((x) => (x.textContent || '').trim()).slice(0, 4) : null;
      const bt = cd ? [...cd.querySelectorAll('button')].find((x) => /Done|تمام/.test(x.textContent || '')) : null;
      if (bt) bt.click();
      for (let i = 0; i < 40; i++) q.step(1, 167);
    }
    // المحطة
    const st = (q.stations() || [])[0];
    if (st) { q.teleport(st.x + 3, st.z, 0, 0); q.step(80, 16.7); }
    o.stationBody = (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 700);
    return o;
  }).catch((e) => ({ error: 'eval ' + String(e.message).slice(0, 70) }));
  await sleep(600);
  const garage = await p.evaluate(() => {
    const c4 = window.__ct4; let ret = null;
    try { ret = typeof c4.garageOpen === 'function' ? c4.garageOpen(true) : String(c4.garageOpen); } catch (e) { ret = 'err ' + e.message.slice(0, 50); }
    return { ret, body: (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 800) };
  }).catch((e) => ({ error: String(e.message).slice(0, 50) }));
  await sleep(500);
  const garageBody2 = await p.evaluate(() => (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 900)).catch(() => null);
  await p.screenshot({ path: '/downloads/b232-lang-en.png' }).catch(() => {});
  console.log(JSON.stringify({ introTxt, r, garage: { ret: garage && garage.ret }, garageBody: garageBody2, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
