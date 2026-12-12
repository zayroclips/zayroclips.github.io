'use strict';
/* qa4/steer.js — heading قبل/بعد سهم شمال/يمين 2 ثانية على 20-30 كم/س */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2]; const TAG = process.argv[3] || 'steer';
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
  const st = () => p.evaluate(() => { const s = window.__qa.state(); return { kmh: +(s.kmh || 0).toFixed(1), speed: +(s.speed || 0).toFixed(1), heading: +(s.heading || 0).toFixed(3), x: Math.round(s.x), z: Math.round(s.z), job: s.job }; }).catch(() => null);
  const build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  const deg = (a, b2) => +(((b2 - a) * 180) / Math.PI).toFixed(1);
  const accelTo = async (target, maxMs) => {
    await p.keyboard.down('KeyW');
    const t0 = Date.now(); let s = await st();
    while (s && s.kmh < target && Date.now() - t0 < maxMs) { await sleep(200); s = await st(); }
    return s;
  };
  const out = { build, runs: [] };
  for (const key of ['KeyA', 'KeyD']) {
    let s = await accelTo(22, 9000);
    const before = s;
    const samples = [];
    await p.keyboard.down(key);
    const t1 = Date.now();
    while (Date.now() - t1 < 2000) { await sleep(250); samples.push(await st()); }
    await p.keyboard.up(key);
    const after = await st();
    await p.keyboard.up('KeyW');
    await p.keyboard.down('KeyS'); await sleep(900); await p.keyboard.up('KeyS');
    await sleep(400);
    out.runs.push({ key, before, after, deltaDeg: deg(before.heading, after.heading), kmhStart: before.kmh, kmhEnd: after.kmh, samples: samples.map((x) => x && x.kmh + 'kmh/' + x.heading) });
  }
  await p.screenshot({ path: `/downloads/${TAG}-end.png` }).catch(() => {});
  console.log(JSON.stringify({ out, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
