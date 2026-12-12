'use strict';
/* qa4/drive4.js — سواقة على محاور الشوارع: نقاط طريق محاذية للمحور + توقف عند التقاطع */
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
  const out = { log: [], errs, targetKmh: TARGET_KMH };
  out.build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  const start = await p.evaluate(() => {
    const q = window.__qa;
    const t0 = q.pickupTest(), s0 = q.state();
    if (!t0 || !t0.spots || !t0.spots.length) return { error: 'مفيش زباين' };
    const sp = t0.spots.slice().sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
    q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7);
    const g = q.goal();
    return { job: q.state().job, pickup: [Math.round(sp.x), Math.round(sp.z)], drop: g ? [Math.round(g.x), Math.round(g.z)] : null };
  }).catch((e) => ({ error: 'eval:' + e.message.slice(0, 80) }));
  await sleep(2200);
  const hud = await p.evaluate(() => {
    const q = window.__qa, t = (document.body.innerText || '').replace(/\n+/g, ' | ');
    const num = (re) => { const m = t.match(re); return m ? Number(m[1]) : null; };
    const stName = (t.split(' | ')[0] || '').trim();
    let street = null; try { const s = q.streetByName(stName); if (s) street = { axis: s.axis, c: s.c, w: s.w }; } catch (e) {}
    return { hud: t.slice(0, 150), routeM: num(/·\s*(\d+)\s*م/), allowedS: num(/·\s*(\d+)\s*ث/), streetName: stName, street };
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  Object.assign(start, hud);
  out.start = start;
  console.log('START', JSON.stringify(start));
  if (!start.drop) { console.log(JSON.stringify(out, null, 1)); await b.close(); return; }
  const CAP = Math.min((start.allowedS || 150) + 15, 220);
  const key = (gasOn, steerDir) => p.evaluate((g, s) => {
    const k = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
    k('ArrowUp', g); k('ArrowLeft', s === 1); k('ArrowRight', s === -1);
  }, gasOn, steerDir);
  const chunk = (secs) => p.evaluate((secs) => {
    const q = window.__qa; for (let i = 0; i < secs; i++) q.step(3, 333);
    const s = q.state(), g = q.goal();
    const t = (document.body.innerText || '').replace(/\n+/g, ' | ');
    const stName = (t.split(' | ')[0] || '').trim();
    let street = null; try { const x = q.streetByName(stName); if (x) street = { axis: x.axis, c: x.c }; } catch (e) {}
    return { job: s.job, x: Math.round(s.x), z: Math.round(s.z), heading: Math.round(s.heading * 100) / 100, speed: Math.round(Math.abs(s.speed) * 10) / 10, meters: Math.round(s.meters), left: g ? Math.round(Math.hypot(g.x - s.x, g.z - s.z)) : null, gx: g ? Math.round(g.x) : null, gz: g ? Math.round(g.z) : null, street };
  }, secs).catch((e) => ({ error: 'eval:' + e.message.slice(0, 60) }));
  let t = 0, steer = 0;
  // معايرة: أي زرار بيزوّد الـheading؟
  const h0 = (await p.evaluate(() => { try { return window.__qa.state().heading; } catch (e) { return null; } }).catch(() => null));
  await key(true, 1);
  await chunk(2);
  const h1 = (await p.evaluate(() => { try { return window.__qa.state().heading; } catch (e) { return null; } }).catch(() => null));
  let sign = 1; // +1 يعني «لف يسار» بيزوّد الـheading
  if (h0 != null && h1 != null && h1 < h0) sign = -1;
  out.calib = { h0, h1, sign };
  console.log('CALIB', JSON.stringify(out.calib));
  while (t < CAP) {
    const c = await chunk(4);
    if (c.error) { out.err = c.error; break; }
    t += 4;
    out.log.push({ t, job: c.job, kmh: c.speed, left: c.left, m: c.meters, heading: c.heading });
    console.log('P', t, c.job, 'kmh', c.speed, 'left', c.left, 'm', c.meters, 'h', c.heading);
    if (c.job !== 'drop') { out.endJob = c.job; break; }
    if (c.left != null && c.left < 6) { out.reached = true; break; }
    const dx = (c.gx ?? c.x) - c.x, dz = (c.gz ?? c.z) - c.z;
    const tgt = Math.abs(dx) > 6 ? Math.atan2(Math.sign(dx), 0) : Math.atan2(0, Math.sign(dz));
    let err = tgt - c.heading; while (err > Math.PI) err -= 2 * Math.PI; while (err < -Math.PI) err += 2 * Math.PI;
    // err>0 يعني محتاج أزوّد الـheading
    const want = Math.abs(err) < 0.08 ? 0 : (err > 0 ? sign : -sign);
    steer = want;
    await key(true, steer);
  }
  out.elapsedS = t;
  const fin = await p.evaluate(() => {
    const q = window.__qa;
    ['ArrowUp', 'ArrowLeft', 'ArrowRight'].forEach((code) => window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })));
    const s0 = q.state(); const g = q.goal();
    const card = document.getElementById('ct4card');
    q.step(120, 333);
    const s1 = q.state();
    let stalls = null; try { stalls = window.__ct4 && window.__ct4.stalls ? window.__ct4.stalls() : null; } catch (e) {}
    return { jobEnd: s0.job, leftM: g ? Math.round(Math.hypot(g.x - s0.x, g.z - s0.z)) : 0, meters: Math.round(s0.meters), fare: s0.fare, money: s0.money, card: card ? (card.innerText || '').replace(/\n+/g, ' | ').slice(0, 220) : null, jobAfter: s1.job, moneyAfter: s1.money, stalls };
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  out.finish = fin;
  console.log('FINISH', JSON.stringify(fin));
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
