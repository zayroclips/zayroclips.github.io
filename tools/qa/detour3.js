'use strict';
/* qa4/detour3.js — مشوار حقيقي: اركب (بفرملة جوه الدايرة) → لف زيادة → الوجهة */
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
  const st = () => p.evaluate(() => { const s = window.__qa.state(); return { v: +s.speed.toFixed(1), m: Math.round(s.meters), x: +s.x.toFixed(1), z: +s.z.toFixed(1), job: s.job, dmg: +s.dmg.toFixed(2) }; }).catch(() => null);
  const goTo = (x, z, kmh) => p.evaluate((x, z, kmh) => { try { window.__qa.driveTo(x, z, kmh); } catch (e) { window.__driveErr = String(e.message).slice(0, 60); } }, x, z, kmh).catch(() => {});
  const stop = async () => { await p.evaluate(() => { try { window.__qa.stopDrive(); } catch (e) {} }).catch(() => {}); await p.keyboard.down('KeyS'); await sleep(1400); await p.keyboard.up('KeyS'); };
  const pick = await p.evaluate(() => { const q = window.__qa, wl = window.__ct4.waiting() || [], s = q.state(); const c = wl.sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0]; if (!c) return null; window.__ct4.pax().choose(c.id); const ch = ((window.__ct4.pax() || {}).list || [])[0] || {}; return { x: +c.x.toFixed(1), z: +c.z.toFixed(1), type: c.type, fare: ch.fare, road: ch.road }; }).catch(() => null);
  const out = { pick, stages: [] };
  await goTo(pick.x, pick.z, 30);
  let s = null, boarded = false;
  for (let i = 0; i < 30 && !boarded; i++) {
    await sleep(350); s = await st();
    const d = Math.hypot(s.x - pick.x, s.z - pick.z);
    if (i % 5 === 0) out.stages.push({ tag: 'approach' + i, d: Math.round(d), ...s });
    if (d < 13) { await stop(); s = await st(); if (s.job === 'drop') boarded = true; else await goTo(pick.x, pick.z, 20); }
  }
  out.boarded = boarded; out.stage = 'afterBoard'; out.afterBoard = await st();
  if (boarded) {
    const dest = await p.evaluate(() => { const g = window.__qa.goal(); return g ? { x: +g.x.toFixed(1), z: +g.z.toFixed(1) } : null; }).catch(() => null);
    out.dest = dest;
    const s1 = await st();
    await goTo(s1.x + 140, s1.z + 140, 45); await sleep(5000); out.detour1 = await st();
    await goTo(s1.x - 60, s1.z + 170, 45); await sleep(5000); out.detour2 = await st();
    await goTo(dest.x, dest.z, 45);
    for (let i = 0; i < 40; i++) { await sleep(400); s = await st(); if (s.job === 'done') break; }
    out.stage = 'done'; out.done = s;
    // لو لسه، افرمل جوه دايرة الوجهة
    if (s && s.job !== 'done') { const d2 = Math.hypot(s.x - dest.x, s.z - dest.z); if (d2 < 16) { await stop(); await sleep(1200); out.doneAfterBrake = await st(); } }
  }
  const card = await p.evaluate(() => { const cd = document.getElementById('ct4card'); const t = cd ? (cd.innerText || '').replace(/\n+/g, ' | ') : ''; const mf = t.match(/الأجرة\s*\|?\s*(\d+)/); const md = t.match(/المسافة\s*\|?\s*(\d+)/); const mt = t.match(/الوقت\s*\|?\s*(\d+)/); return { w: cd ? Math.round(cd.getBoundingClientRect().width) : 0, text: t.slice(0, 200), fare: mf ? Number(mf[1]) : null, dist: md ? Number(md[1]) : null, secs: mt ? Number(mt[1]) : null }; }).catch(() => null);
  await p.screenshot({ path: '/downloads/b216detour3-card.png' }).catch(() => {});
  console.log(JSON.stringify({ out, card, diff: card && card.fare != null && pick ? card.fare - pick.fare : null, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
