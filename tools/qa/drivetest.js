'use strict';
/* qa4/drivetest.js — هل __qa.driveTo بيحرّك العربية فعلًا على صفحة نضيفة؟ */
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
  await sleep(1500);
  const st = () => p.evaluate(() => { const s = window.__qa.state(); return { v: +s.speed.toFixed(1), m: Math.round(s.meters), x: Math.round(s.x), z: Math.round(s.z), h: +s.heading.toFixed(2), job: s.job }; }).catch(() => null);
  const out = { s0: await st() };
  // اختر أقرب زبون من غير تلي بورت
  out.pick = await p.evaluate(() => { const q = window.__qa, wl = window.__ct4.waiting() || [], s = q.state(); const c = wl.sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0]; if (!c) return null; window.__ct4.pax().choose(c.id); const ch = ((window.__ct4.pax() || {}).list || [])[0] || {}; return { x: Math.round(c.x), z: Math.round(c.z), dist: Math.round(Math.hypot(c.x - s.x, c.z - s.z)), type: c.type, fare: ch.fare, road: ch.road }; }).catch(() => null);
  // جرّب driveTo
  await p.evaluate((t) => { try { window.__qa.driveTo(t.x, t.z, 40); } catch (e) { window.__driveErr = String(e.message).slice(0, 60); } }, out.pick).catch(() => {});
  const samples = [];
  for (let i = 0; i < 8; i++) { await sleep(600); samples.push(await st()); }
  out.driveToSamples = samples;
  out.driveErr = await p.evaluate(() => window.__driveErr || null).catch(() => null);
  // لو مفيش حركة: مفاتيح حقيقية
  if (samples.every((s) => s && s.v < 1)) {
    await p.keyboard.down('KeyW'); await sleep(2500);
    out.keySample = await st();
    await p.keyboard.up('KeyW');
  }
  console.log(JSON.stringify({ out, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
