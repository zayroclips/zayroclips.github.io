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
  const keys = await p.evaluate(() => { const h = window.__ct4.hud; return h ? Object.keys(h).filter((k) => /card|trip|result|station|chip/i.test(k)) : 'no hud'; }).catch(() => null);
  const shown = await p.evaluate(() => {
    const h = window.__ct4.hud;
    if (!h || !h.tripResult) return { error: 'مفيش hud.tripResult' };
    h.tripResult({ grade: 'A', fare: 84, tip: 21, combo: 5, total: 110, meters: 1240, secs: 96, viols: 2, violDetail: 'Light 1 · Bump 1', base: 84, mult: 1 });
    return { ok: true };
  }).catch((e) => ({ error: String(e.message).slice(0, 60) }));
  await sleep(800);
  const card = await p.evaluate(() => { const cd = document.getElementById('ct4card'); return { w: cd ? Math.round(cd.getBoundingClientRect().width) : 0, txt: cd ? (cd.innerText || '').replace(/\n+/g, ' | ').slice(0, 420) : null, btns: cd ? [...cd.querySelectorAll('button')].map((x) => (x.textContent || '').trim()).slice(0, 5) : null }; }).catch(() => null);
  await p.screenshot({ path: '/downloads/b233-hudcard.png' }).catch(() => {});
  console.log(JSON.stringify({ keys, shown, card, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
