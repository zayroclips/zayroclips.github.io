'use strict';
/* qa4/drive3.js — مشوار بسواقة حقيقية على محاور الشوارع + فك التعليق */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const TARGET_KMH = Number(process.argv[3] || 0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('#lobby'))).catch(() => false)) break; }
  await sleep(700);
  const pt = await p.evaluate(() => { const l = document.querySelector('#lobby [data-mode="play"]'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (pt) await p.mouse.click(pt.x, pt.y);
  await sleep(1000);
  const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(700); }
  const out = { build: null, log: [], errs, targetKmh: TARGET_KMH };
  out.build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  // ١) ركّب زبون + اقرأ الوجهة والمسموح
  const start = await p.evaluate(() => {
    const q = window.__qa;
    const t0 = q.pickupTest(), s0 = q.state();
    if (!t0 || !t0.spots || !t0.spots.length) return { error: 'مفيش زباين' };
    const sp = t0.spots.slice().sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
    q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7);
    const g = q.goal();
    return { job: q.state().job, pickup: [Math.round(sp.x), Math.round(sp.z)], drop: g ? [Math.round(g.x), Math.round(g.z)] : null, meters0: q.state().meters };
  }).catch((e) => ({ error: 'eval:' + e.message.slice(0, 90) }));
  await sleep(2500);
  const hudInfo = await p.evaluate(() => {
    const q = window.__qa, hud = (document.body.innerText || '').replace(/\n+/g, ' | ');
    const num = (t, re) => { const m = t.match(re); return m ? Number(m[1]) : null; };
    const g = q.goal(); const s = q.state();
    return { hud: hud.slice(0, 170), routeM: num(hud, /·\s*(\d+)\s*م/), allowedS: num(hud, /·\s*(\d+)\s*ث/), drop: g ? [Math.round(g.x), Math.round(g.z)] : null, job: s.job };
  }).catch((e) => ({ error: 'eval:' + e.message.slice(0, 80) }));
  Object.assign(start, hudInfo);
  out.start = start;
  console.log('START', JSON.stringify(start));
  if (start.error || !start.drop) { console.log(JSON.stringify(out, null, 1)); await b.close(); return; }
  const CAP = Math.min((start.allowedS || 180) + 15, 220);
  let t = 0, sign = 1, bestD = 1e9, worsen = 0, steer = 0, gas = true;
  const setKeys = (gasOn, steerDir) => p.evaluate((gasOn, steerDir) => {
    const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
    key('ArrowUp', gasOn);
    key('ArrowLeft', steerDir === 1); key('ArrowRight', steerDir === -1);
  }, gasOn, steerDir);
  const chunk = (secs) => p.evaluate((secs) => {
    const q = window.__qa;
    for (let i = 0; i < secs; i++) q.step(3, 333);
    const s = q.state(), g = q.goal();
    return { job: s.job, x: Math.round(s.x), z: Math.round(s.z), heading: s.heading, speed: Math.round(Math.abs(s.speed) * 10) / 10, meters: Math.round(s.meters), left: g ? Math.round(Math.hypot(g.x - s.x, g.z - s.z)) : null, gx: g ? Math.round(g.x) : null, gz: g ? Math.round(g.z) : null };
  }, secs).catch((e) => ({ error: 'eval:' + e.message.slice(0, 80) }));
  await setKeys(true, 0);
  let stuck = 0;
  while (t < CAP) {
    const c = await chunk(5);
    if (c.error) { out.err = c.error; break; }
    t += 5;
    out.log.push({ t, job: c.job, kmh: c.speed, left: c.left, m: c.meters });
    console.log('PROGRESS', JSON.stringify({ t, job: c.job, kmh: c.speed, left: c.left, m: c.meters, steer, stuck }));
    if (c.job !== 'drop') { out.endJob = c.job; break; }
    if (c.left != null && c.left < 6) { out.reached = true; break; }
    // محور الحركة: x الأول لو الفرق أكبر، بعدين z
    const dx = (c.gx ?? c.x) - c.x, dz = (c.gz ?? c.z) - c.z;
    let tgt;
    if (Math.abs(dx) > 8) tgt = Math.atan2(Math.sign(dx), 0); else tgt = Math.atan2(0, Math.sign(dz));
    let err = tgt - c.heading; while (err > Math.PI) err -= 2 * Math.PI; while (err < -Math.PI) err += 2 * Math.PI;
    const want = Math.abs(err) < 0.12 ? 0 : (err > 0 ? sign : -sign);
    steer = want;
    // فك التعليق: لو واقف 3 مرات ورا بعض، ارجع لورا شوط صغير
    if (c.speed < 2) stuck++; else stuck = 0;
    let gasNow = true;
    if (stuck >= 3) {
      await setKeys(false, 0);
      await p.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowDown', bubbles: true })); const q = window.__qa; for (let i = 0; i < 10; i++) q.step(3, 333); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowDown', bubbles: true })); }).catch(() => {});
      stuck = 0; t += 5;
    } else {
      if (TARGET_KMH > 0) gasNow = c.speed < TARGET_KMH + 3;
      if (Math.abs(err) > 0.5) gasNow = false;   // لف الأول وبعدين دوس
      await setKeys(gasNow, steer);
    }
  }
  out.elapsedS = t;
  const fin = await p.evaluate(() => {
    const q = window.__qa; const key = (code) => window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
    ['ArrowUp', 'ArrowLeft', 'ArrowRight'].forEach(key);
    const s0 = q.state(); q.step(180, 333);
    const card = document.getElementById('ct4card');
    const s = q.state();
    return { job: s0.job, leftM: Math.round(Math.hypot((q.goal() || s0).x - s0.x, (q.goal() || s0).z - s0.z)), meters: Math.round(s0.meters), fare: s0.fare, money: s0.money, cardText: card ? (card.innerText || '').replace(/\n+/g, ' | ').slice(0, 260) : null, jobAfter: s.job, moneyAfter: s.money };
  }).catch((e) => ({ error: 'eval:' + e.message.slice(0, 80) }));
  out.finish = fin;
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
