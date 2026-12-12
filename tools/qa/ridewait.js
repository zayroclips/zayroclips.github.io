'use strict';
/* qa4/ridewait.js — عدّاد الوقوف بعد ما الزبون يركب: العدّاد، التحذير، والإلغاء (b181) */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('#lobby'))).catch(() => false)) break; }
  await sleep(800);
  const pt = await p.evaluate(() => { const l = document.querySelector('#lobby [data-mode="play"]'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (pt) await p.mouse.click(pt.x, pt.y);
  await sleep(1200);
  const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(800); }
  const out = { build: null, board: null, timeline: [], cancelAt: null, errs };
  out.build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  // أقرب زبون مستني
  const spot = await p.evaluate(() => { try { const t = window.__qa.pickupTest(); const st = window.__qa.state(); const s = (t.spots || []).slice().sort((a, b) => Math.hypot(a.x - st.x, a.z - st.z) - Math.hypot(b.x - st.x, b.z - st.z))[0]; return s ? { x: s.x, z: s.z, street: s.street, count: t.count } : null; } catch (e) { return null; } });
  out.spot = spot;
  if (!spot) { console.log(JSON.stringify(out, null, 1)); await b.close(); return; }
  const st = await p.evaluate((x, z) => { try { window.__qa.teleport(x, z, 0, 0); window.__qa.step(90, 16.7); const s = window.__qa.state(); return { job: s.job, fare: s.fare, meters: s.meters, speed: s.speed }; } catch (e) { return { err: String(e.message).slice(0, 100) }; } }, spot.x, spot.z).catch((e) => ({ err: String(e.message) }));
  out.board = st;
  const snap = () => p.evaluate(() => {
    try {
      const s = window.__qa.state();
      const body = (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 200);
      return { job: s.job, fare: s.fare, meters: s.meters, speed: s.speed, money: s.money, hud: body };
    } catch (e) { return { err: String(e.message).slice(0, 80) }; }
  });
  if (st.job && st.job !== 'idle') {
    const res = await p.evaluate(() => {
      const tl = []; let cancelAt = null;
      for (let t = 1; t <= 80; t++) {
        try { window.__qa.step(60, 16.7); } catch (e) { tl.push({ t, err: String(e.message).slice(0, 60) }); break; }
        let s; try { s = window.__qa.state(); } catch (e) { break; }
        const hud = (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 160);
        tl.push({ t, job: s.job, fare: s.fare, speed: s.speed, money: s.money, hud });
        if (s.job === 'idle' || s.job === 'failed') { cancelAt = t; break; }
      }
      return { tl, cancelAt };
    }).catch((e) => ({ err: String(e.message).slice(0, 80) }));
    if (res.err) out.stepErr = res.err;
    const tl = res.tl || [];
    let lastHud = '';
    for (const r of tl) { if (r.hud && r.hud !== lastHud) { out.timeline.push(r); lastHud = r.hud; } }
    out.ticks = tl.length; out.last = tl[tl.length - 1]; out.cancelAt = res.cancelAt;
  }
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
