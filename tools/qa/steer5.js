'use strict';
/* qa4/steer5.js — دلتا ثابتة 16.7ms: سرّع بـstep لحد 25، سيب الدواسة، سكّر 2 ثانية لعبة */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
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
  await sleep(1800);
  const out = { build: await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } }), runs: [] };
  for (const key of ['KeyA', 'KeyD']) {
    await p.keyboard.down('KeyW');
    const acc = await p.evaluate(() => { const q = window.__qa; let i = 0; for (; i < 400 && q.state().speed < 25; i++) q.step(1, 16.7); return { iters: i, v: +q.state().speed.toFixed(1) }; }).catch((e) => ({ err: e.message.slice(0, 50) }));
    await p.keyboard.up('KeyW');
    const settle = await p.evaluate(() => { const q = window.__qa; for (let i = 0; i < 6; i++) q.step(1, 16.7); return { v: +q.state().speed.toFixed(1), h: +q.state().heading.toFixed(3) }; }).catch(() => null);
    await p.keyboard.down(key);
    const turn = await p.evaluate(() => {
      const q = window.__qa; const h0 = q.state().heading; const v0 = q.state().speed; const samples = [];
      for (let i = 0; i < 120; i++) { q.step(1, 16.7); if (i % 30 === 29) samples.push(+(q.state().speed).toFixed(1) + '/' + q.state().heading.toFixed(2)); }
      const h1 = q.state().heading; const d = ((h1 - h0) * 180) / Math.PI;
      return { h0: +h0.toFixed(3), h1: +h1.toFixed(3), v0: +v0.toFixed(1), v1: +q.state().speed.toFixed(1), deg: +d.toFixed(1), degNorm: +(((d + 540) % 360) - 180).toFixed(1), samples };
    }).catch((e) => ({ err: String(e.message).slice(0, 50) }));
    await p.keyboard.up(key);
    out.runs.push({ key, acc, settle, turn });
    await sleep(200);
  }
  await p.screenshot({ path: `/downloads/b216s5-end.png` }).catch(() => {});
  console.log(JSON.stringify({ out, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
