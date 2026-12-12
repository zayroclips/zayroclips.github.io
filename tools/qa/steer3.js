'use strict';
/* qa4/steer3.js — نفس القياس بس بوقت لعبة مضبوط: 2 ثانية = 12 × step(1,167) */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2]; const TAG = process.argv[3] || 'steer3';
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
  const build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  const out = { build, runs: [] };
  for (const key of ['KeyA', 'KeyD']) {
    // سرّع لحد ~28 كم/س
    await p.keyboard.down('KeyW');
    let s = await p.evaluate(() => window.__qa.state().speed).catch(() => 0);
    for (let i = 0; i < 60 && s < 28; i++) { await sleep(120); s = await p.evaluate(() => window.__qa.state().speed).catch(() => 0); }
    await p.keyboard.up('KeyW');
    const r = await p.evaluate((key) => { /* placeholder */ return null; }, key);
    await p.keyboard.down(key);
    const res = await p.evaluate(() => {
      const q = window.__qa; const h0 = q.state().heading; const v0 = q.state().speed;
      for (let i = 0; i < 12; i++) q.step(1, 167);
      const h1 = q.state().heading; const v1 = q.state().speed;
      const d = ((h1 - h0) * 180) / Math.PI;
      return { h0: +h0.toFixed(3), h1: +h1.toFixed(3), v0: +v0.toFixed(1), v1: +v1.toFixed(1), deg: +d.toFixed(1), degNorm: +(((d + 540) % 360) - 180).toFixed(1) };
    }).catch((e) => ({ err: String(e.message).slice(0, 60) }));
    await p.keyboard.up(key);
    out.runs.push({ key, ...res });
    await sleep(300);
  }
  await p.screenshot({ path: `/downloads/${TAG}-end.png` }).catch(() => {});
  console.log(JSON.stringify({ out, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
