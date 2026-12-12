'use strict';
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
  await sleep(900);
  const r = await p.evaluate(() => {
    const q = window.__qa, o = { timeline: [] };
    const wl = window.__ct4.waiting() || [], s0 = q.state();
    const c0 = wl.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
    if (c0) {
      window.__ct4.pax().choose(c0.id);
      const ch = ((window.__ct4.pax() || {}).list || [])[0] || {};
      o.panelFare = ch.fare; o.road = ch.road;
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
    o.fareLive = q.state().fare; o.dmg = q.state().dmg;
    o.tow = q.towProbe ? q.towProbe() : null; return o;
    // 8 ثواني لعبة بخطوات نص ثانية
    return o;
  }).catch((e) => ({ error: 'eval ' + String(e.message).slice(0, 60) }));
  const tl = [];
  for (let i = 0; i < 26; i++) { await sleep(2500); tl.push(await p.evaluate(() => { const s = window.__qa.state(); return { fuel: +s.fuel.toFixed(1) }; }).catch(() => null)); }
  const toastTxt = await p.evaluate(() => { const els = [...document.querySelectorAll('div,span')].filter((e) => /الونش/.test(e.textContent || '') && e.children.length === 0); return els.map((e) => (e.textContent || '').trim()).slice(-3); }).catch(() => []);
  console.log(JSON.stringify({ r, tl, toastTxt, errs }));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
