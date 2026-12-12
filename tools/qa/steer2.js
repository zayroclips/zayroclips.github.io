'use strict';
/* qa4/steer2.js — سهم شمال/يمين 2 ثانية على 20-30 كم/س (speed = كم/س) */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2]; const TAG = process.argv[3] || 'steer2';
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
  await sleep(2500);
  const st = () => p.evaluate(() => { const s = window.__qa.state(); return { kmh: +(s.speed || 0).toFixed(1), heading: +(s.heading || 0).toFixed(3), x: Math.round(s.x), z: Math.round(s.z) }; }).catch(() => null);
  const build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  const deg = (a, b2) => +(((b2 - a) * 180) / Math.PI).toFixed(1);
  const norm = (d) => +(((d + 540) % 360) - 180).toFixed(1);
  const settle = async (lo, hi) => {
    await p.keyboard.down('KeyW');
    let s = await st(), t0 = Date.now();
    while (s && s.kmh < hi && Date.now() - t0 < 12000) { await sleep(150); s = await st(); }
    await p.keyboard.up('KeyW');
    t0 = Date.now();
    while (s && s.kmh > lo && Date.now() - t0 < 6000) { await p.keyboard.down('KeyS'); await sleep(120); await p.keyboard.up('KeyS'); s = await st(); }
    return s;
  };
  const out = { build, runs: [] };
  for (const key of ['KeyA', 'KeyD']) {
    const before = await settle(26, 34);
    const samples = [];
    await p.keyboard.down(key);
    const t1 = Date.now();
    while (Date.now() - t1 < 2000) { await sleep(200); samples.push(await st()); }
    await p.keyboard.up(key);
    const after = await st();
    out.runs.push({ key, before, after, deltaDeg: norm(deg(before.heading, after.heading)), samples: samples.map((x) => x && x.kmh + '/' + x.heading) });
    await sleep(300);
  }
  await p.screenshot({ path: `/downloads/${TAG}-end.png` }).catch(() => {});
  console.log(JSON.stringify({ out, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
