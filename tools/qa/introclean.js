'use strict';
/* qa4/introclean.js — يستنى intro تظهر، يدوس «ابدأ»، ويقيس 30 ثانية */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2]; const TAG = process.argv[3] || 'iclean';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  const t0 = Date.now();
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  let btn = null;
  for (let i = 0; i < 60 && !btn; i++) {
    await sleep(400);
    btn = await p.evaluate(() => {
      const i2 = document.getElementById('intro'); if (!i2) return null;
      const r0 = i2.getBoundingClientRect(); if (r0.width < 10) return null;
      const bt = [...i2.querySelectorAll('button')].find((x) => x.getBoundingClientRect().width > 10);
      if (!bt) return null; const r = bt.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, t: (bt.textContent || '').trim() };
    }).catch(() => null);
  }
  const introAppearedAt = ((Date.now() - t0) / 1000).toFixed(1);
  await p.screenshot({ path: `/downloads/${TAG}-intro.png` }).catch(() => {});
  if (btn) await p.mouse.click(btn.x, btn.y).catch(() => {});
  const t1 = Date.now(); const log = [];
  for (let s = 1; s <= 30; s++) {
    await sleep(1000);
    log.push(await p.evaluate(() => { const i = document.getElementById('intro'); const r = i ? i.getBoundingClientRect() : null; const cs = i ? getComputedStyle(i) : null; return { w: r ? Math.round(r.width) : 0, pe: cs ? cs.pointerEvents : null, disp: cs ? cs.display : null, ls: Object.entries(localStorage).map(([k, v]) => k + '=' + v).join(',') }; }).catch(() => null));
  }
  await p.screenshot({ path: `/downloads/${TAG}-after30.png` }).catch(() => {});
  const bad = log.map((x, i) => ({ s: i + 1, ...x })).filter((x) => x && (x.w > 0 || x.pe !== 'none'));
  console.log(JSON.stringify({ url: URL_, btn, introAppearedAt, samples: log.length, elapsed: ((Date.now() - t1) / 1000).toFixed(1), badCount: bad.length, bad, first: log[0], last: log[log.length - 1], errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
