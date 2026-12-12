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
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('[data-mode="play"]'))).catch(() => false)) break; }
  let ib = null;
  for (let i = 0; i < 45 && !ib; i++) { await sleep(400); ib = await p.evaluate(() => { const i2 = document.getElementById('intro'); if (!i2 || i2.getBoundingClientRect().width < 10) return null; const bt = [...i2.querySelectorAll('button')].find((x) => x.getBoundingClientRect().width > 10); if (!bt) return null; const r = bt.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null); }
  if (ib) await p.mouse.click(ib.x, ib.y).catch(() => {});
  await sleep(1200);
  const out = await p.evaluate(() => {
    const q = window.__qa, o = { keys: Object.keys(q).sort() };
    try { o.fareDiag = q.fareDiag ? q.fareDiag() : 'مفيش fareDiag'; } catch (e) { o.fareDiag = 'err ' + e.message.slice(0, 80); }
    try { o.waiting = (window.__ct4.waiting() || []).map((x) => ({ type: x.type, typeId: x.typeId, fareMul: x.fareMul })).slice(0, 8); } catch (e) {}
    try { o.paxList = ((window.__ct4.pax() || {}).list || []).map((x) => ({ kind: x.kind, kindId: x.kindId, fare: x.fare, road: x.road, dist: x.dist, tipExp: x.tipExp })).slice(0, 8); } catch (e) {}
    return o;
  }).catch((e) => ({ error: e.message.slice(0, 80) }));
  console.log(JSON.stringify({ out, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
