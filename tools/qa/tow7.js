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
  await sleep(800);
  const meta = await p.evaluate(() => { const q = window.__qa; return { stateKeys: Object.keys(q.state()), ecoKeys: Object.keys(q).filter((k) => /eco|econ|fuel|fps/i.test(k)) }; }).catch(() => null);
  const tow = await p.evaluate(() => { try { return window.__qa.towProbe(); } catch (e) { return 'err'; } }).catch(() => null);
  const tl = [];
  for (let i = 0; i < 10; i++) {
    await sleep(2000);
    tl.push(await p.evaluate(() => { const s = window.__qa.state(); return { fuel: s.fuel, fps: s.fps, t: Date.now() }; }).catch(() => null));
  }
  console.log(JSON.stringify({ meta, tow, tl, errs }));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
