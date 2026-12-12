'use strict';
/* qa4/detour2.js — (٣) مشوار حقيقي بلف زيادة: عدّاد >> road، والمدفوع لازم = البانل */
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
  const st = () => p.evaluate(() => { const s = window.__qa.state(); return { v: +s.speed.toFixed(1), m: Math.round(s.meters), x: Math.round(s.x), z: Math.round(s.z), job: s.job, dmg: +s.dmg.toFixed(2) }; }).catch(() => null);
  const pick = await p.evaluate(() => { const q = window.__qa, wl = window.__ct4.waiting() || [], s = q.state(); const c = wl.sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0]; if (!c) return null; window.__ct4.pax().choose(c.id); const ch = ((window.__ct4.pax() || {}).list || [])[0] || {}; return { x: Math.round(c.x), z: Math.round(c.z), type: c.type, fare: ch.fare, road: ch.road }; }).catch(() => null);
  const goTo = async (x, z, kmh) => { await p.evaluate((x, z, kmh) => { try { window.__qa.driveTo(x, z, kmh); } catch (e) { window.__driveErr = String(e.message).slice(0, 60); } }, x, z, kmh).catch(() => {}); };
  const waitJob = async (want, maxMs) => { const t0 = Date.now(); let s = await st(); while (Date.now() - t0 < maxMs) { if (s && s.job === want) return s; await sleep(400); s = await st(); } return s; };
  const out = { pick, stages: [] };
  await goTo(pick.x, pick.z, 35);
  let s = await waitJob('drop', 14000);
  out.stages.push({ tag: 'board', ...s });
  // وجهة
  const dest = await p.evaluate(() => { const g = window.__qa.goal(); return g ? { x: Math.round(g.x), z: Math.round(g.z) } : null; }).catch(() => null);
  out.dest = dest;
  // لف زيادة: نقطتين بعيدين عن الوجهة
  const s1 = await st();
  await goTo(s1.x + 130, s1.z + 130, 45);
  await sleep(6000);
  out.stages.push({ tag: 'detour1', ...(await st()) });
  await goTo(s1.x - 40, s1.z + 150, 45);
  await sleep(6000);
  out.stages.push({ tag: 'detour2', ...(await st()) });
  // الوجهة
  await goTo(dest.x, dest.z, 45);
  s = await waitJob('done', 30000);
  out.stages.push({ tag: 'done', ...s });
  const card = await p.evaluate(() => { const cd = document.getElementById('ct4card'); const t = cd ? (cd.innerText || '').replace(/\n+/g, ' | ') : ''; const mf = t.match(/الأجرة\s*\|?\s*(\d+)/); const md = t.match(/المسافة\s*\|?\s*(\d+)/); const mt = t.match(/الوقت\s*\|?\s*(\d+)/); return { w: cd ? Math.round(cd.getBoundingClientRect().width) : 0, text: t.slice(0, 200), fare: mf ? Number(mf[1]) : null, dist: md ? Number(md[1]) : null, secs: mt ? Number(mt[1]) : null }; }).catch(() => null);
  await p.screenshot({ path: '/downloads/b216detour2-card.png' }).catch(() => {});
  console.log(JSON.stringify({ out, card, panelFare: pick && pick.fare, expected: pick ? Math.round(20 + pick.road * 0.045) : null, diff: card && card.fare != null && pick ? card.fare - pick.fare : null, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
