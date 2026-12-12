'use strict';
/* qa4/steer4.js — هل الدواسة بتفضل معلّقة بعد ما أسيب المفتاح؟ + سكّر 2 ثانية بوقت حقيقي */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2]; const TAG = process.argv[3] || 'steer4';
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
  await sleep(2000);
  const st = () => p.evaluate(() => { const s = window.__qa.state(); return { v: +(s.speed || 0).toFixed(1), h: +(s.heading || 0).toFixed(3) }; }).catch(() => null);
  const out = { coast: [], turn: [] };
  await p.keyboard.down('KeyW');
  let s = await st();
  for (let i = 0; i < 60 && s.v < 26; i++) { await sleep(120); s = await st(); }
  await p.keyboard.up('KeyW');
  const t0 = Date.now();
  while (Date.now() - t0 < 2000) { await sleep(250); out.coast.push(await st()); }
  const before = await st();
  await p.keyboard.down('KeyA');
  const t1 = Date.now();
  while (Date.now() - t1 < 2000) { await sleep(200); out.turn.push(await st()); }
  await p.keyboard.up('KeyA');
  const after = await st();
  out.before = before; out.after = after;
  out.deltaDeg = +((((after.h - before.h) * 180) / Math.PI + 540) % 360 - 180).toFixed(1);
  await p.screenshot({ path: `/downloads/${TAG}-end.png` }).catch(() => {});
  console.log(JSON.stringify({ out, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
