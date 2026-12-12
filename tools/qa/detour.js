'use strict';
/* qa4/detour.js — (٣) لف زيادة: العدّاد >> road، والمدفوع لازم يساوي البانل */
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
  const st = () => p.evaluate(() => { const s = window.__qa.state(); return { v: +s.speed.toFixed(1), m: Math.round(s.meters), dmg: +s.dmg.toFixed(2), h: +s.heading.toFixed(2), job: s.job }; }).catch(() => null);
  const board = await p.evaluate(() => {
    const q = window.__qa, wl = window.__ct4.waiting() || [], s0 = q.state();
    const c0 = wl.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
    if (!c0) return { error: 'مفيش زبون' };
    window.__ct4.pax().choose(c0.id);
    const ch = ((window.__ct4.pax() || {}).list || [])[0] || {};
    q.teleport(c0.x, c0.z, 0, 0); q.step(140, 16.7);
    const g = q.goal();
    return { type: c0.type, panelFare: ch.fare, road: ch.road, job: q.state().job, meters: Math.round(q.state().meters), dest: g ? { x: Math.round(g.x), z: Math.round(g.z) } : null };
  }).catch((e) => ({ error: e.message.slice(0, 60) }));
  const log = [];
  log.push({ tag: 'board', ...(await st()) });
  // طريقة 1: driveTo + وقت حقيقي
  await p.evaluate(() => { const q = window.__qa, s = q.state(); try { q.driveTo(s.x + 80, s.z, 45); } catch (e) {} }).catch(() => {});
  await sleep(3500);
  log.push({ tag: 'driveTo3.5s', ...(await st()) });
  // طريقة 2: مفاتيح حقيقية
  await p.keyboard.down('KeyW');
  await sleep(2500);
  log.push({ tag: 'W2.5s', ...(await st()) });
  await p.keyboard.down('KeyA');
  await sleep(2000);
  log.push({ tag: 'W+A', ...(await st()) });
  await p.keyboard.up('KeyA');
  await p.keyboard.down('KeyD');
  await sleep(2000);
  log.push({ tag: 'W+D', ...(await st()) });
  await p.keyboard.up('KeyD');
  await p.keyboard.up('KeyW');
  log.push({ tag: 'release', ...(await st()) });
  const finish = await p.evaluate(() => {
    const q = window.__qa, o = {};
    const g = q.goal(); if (!g) return { error: 'مفيش وجهة' };
    o.metersBeforeGoal = Math.round(q.state().meters);
    q.teleport(g.x, g.z, 0, 0);
    for (let i = 0; i < 200 && q.state().job !== 'done'; i++) q.step(1, 167);
    q.step(60, 167);
    const cd = document.getElementById('ct4card');
    o.cardW = cd ? Math.round(cd.getBoundingClientRect().width) : 0;
    o.cardText = cd ? (cd.innerText || '').replace(/\n+/g, ' | ').slice(0, 220) : null;
    const t = o.cardText || '';
    const mf = t.match(/الأجرة\s*\|?\s*(\d+)/); const md = t.match(/المسافة\s*\|?\s*(\d+)/);
    o.cardFare = mf ? Number(mf[1]) : null; o.cardDist = md ? Number(md[1]) : null;
    o.job = q.state().job;
    return o;
  }).catch((e) => ({ error: e.message.slice(0, 60) }));
  await sleep(200);
  await p.screenshot({ path: `/downloads/b216detour-card.png` }).catch(() => {});
  const boardOk = board && !board.error;
  const expected = boardOk ? Math.round((20 + (board.road || 0) * 0.045)) : null;
  console.log(JSON.stringify({ board, expected, log, finish, diff: finish && finish.cardFare != null && boardOk ? finish.cardFare - board.panelFare : null, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
