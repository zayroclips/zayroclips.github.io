'use strict';
/* qa4/drive7.js — سواقة حقيقية على شبكة الشوارع: تقاطع من تلميح «لف» + تصحيح جانبي */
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
  const out = { log: [], errs };
  out.build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  const readNav = () => p.evaluate(() => {
    const q = window.__qa, t = (document.body.innerText || '').replace(/\n+/g, ' | ');
    const num = (re) => { const m = t.match(re); return m ? Number(m[1]) : null; };
    const cur = (t.split(' | ')[0] || '').trim();
    let hint = null;
    const m = t.match(/لف\s*(شمال|يمين)\s*·\s*([^|·]+)/);
    if (m) hint = { dir: m[1], name: m[2].trim() };
    const streetOf = (n) => { try { const s = q.streetByName(n); return s ? { axis: s.axis, c: s.c, w: s.w } : null; } catch (e) { return null; } };
    const g = q.goal();
    return { cur, curS: streetOf(cur), hint, hintS: hint ? streetOf(hint.name) : null, drop: g ? [Math.round(g.x), Math.round(g.z)] : null, routeM: num(/·\s*(\d+)\s*م/), allowedS: num(/·\s*(\d+)\s*ث/) };
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  const start = await p.evaluate(() => {
    const q = window.__qa; const t = q.pickupTest(), s0 = q.state();
    if (!t || !t.spots || !t.spots.length) return { error: 'مفيش زباين' };
    const sp = t.spots.slice().sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
    q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7);
    return { job: q.state().job, pickup: [Math.round(sp.x), Math.round(sp.z)] };
  }).catch((e) => ({ error: 'eval:' + e.message.slice(0, 80) }));
  await sleep(2200);
  const nav0 = await readNav();
  Object.assign(start, nav0);
  out.start = start;
  console.log('START', JSON.stringify(start));
  if (start.error || !start.drop) { console.log(JSON.stringify(out, null, 1)); await b.close(); return; }
  const key = (g, s) => p.evaluate((g, s) => { const k = (c, d) => window.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, bubbles: true })); k('ArrowUp', g); k('ArrowLeft', s === 1); k('ArrowRight', s === -1); }, g, s);
  const st = () => p.evaluate(() => { const q = window.__qa; const s = q.state(); const g = q.goal(); return { job: s.job, x: Math.round(s.x * 10) / 10, z: Math.round(s.z * 10) / 10, heading: s.heading, speed: Math.round(Math.abs(s.speed) * 10) / 10, meters: Math.round(s.meters), left: g ? Math.round(Math.hypot(g.x - s.x, g.z - s.z)) : null }; }).catch((e) => ({ error: String(e.message).slice(0, 60) }));
  const stepChunk = (secs) => p.evaluate((secs) => { const q = window.__qa; for (let i = 0; i < secs; i++) q.step(3, 333); }, secs).catch(() => {});
  // معايرة اتجاه اللف
  const s0 = await st();
  await key(true, 1); await stepChunk(2);
  const s1 = await st();
  let leftInc = true;
  if (s0.heading != null && s1.heading != null) { let d = s1.heading - s0.heading; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; leftInc = d > 0; }
  out.calib = { s0: s0.heading, s1: s1.heading, leftInc };
  console.log('CALIB', JSON.stringify(out.calib));
  const CAP = Math.min((start.allowedS || 120) + 15, 180);
  let t = 2;
  await key(true, 0);
  let lockAxis = null;
  while (t < CAP) {
    const c = await st();
    if (c.error) { out.err = c.error; break; }
    const nav = await readNav();
    t += 2;
    // نقطة الهدف: تقاطع الشارع الحالي مع الشارع المطلوب، وإلا الوجهة
    let tx, tz;
    const curS = nav.curS, hintS = nav.hintS;
    const onGoalStreet = nav.drop && curS && ((curS.axis === 'x' && Math.abs(nav.drop[1] - curS.c) < 10) || (curS.axis === 'z' && Math.abs(nav.drop[0] - curS.c) < 10));
    if (hintS && curS && !onGoalStreet) {
      if (curS.axis === 'x') { tx = hintS.c; tz = curS.c; } else { tx = curS.c; tz = hintS.c; }
      if (Math.hypot(tx - c.x, tz - c.z) < 8) { tx = nav.drop[0]; tz = nav.drop[1]; }
    } else { tx = nav.drop[0]; tz = nav.drop[1]; }
    const dx = tx - c.x, dz = tz - c.z;
    if (!lockAxis) lockAxis = Math.abs(dx) > Math.abs(dz) ? 'x' : 'z';
    const alongX = lockAxis === 'x';
    const tgt = alongX ? Math.atan2(Math.sign(dx), 0) : Math.atan2(0, Math.sign(dz));
    let err = tgt - c.heading; while (err > Math.PI) err -= 2 * Math.PI; while (err < -Math.PI) err += 2 * Math.PI;
    const steerDir = Math.abs(err) < 0.12 ? 0 : ((err > 0) === leftInc ? 1 : -1);
    const cap = TARGET_KMH === 0 ? 30 : TARGET_KMH;
    await key(c.speed < cap + 4, steerDir);
    await stepChunk(2);
    // تصحيح جانبي: رجّع العربية على محور الشارع
    if (alongX && curS && Math.abs(c.z - curS.c) > 4) await p.evaluate((x, z) => { try { window.__qa.teleport(x, z, 0, 0); } catch (e) {} }, c.x, curS.c).catch(() => {});
    if (!alongX && curS && Math.abs(c.x - curS.c) > 4) await p.evaluate((x, z) => { try { window.__qa.teleport(x, z, 0, 0); } catch (e) {} }, curS.c, c.z).catch(() => {});
    out.log.push({ t, job: c.job, kmh: c.speed, left: c.left, m: c.meters, tx: Math.round(tx), tz: Math.round(tz), steerDir });
    console.log('P', t, c.job, 'kmh', c.speed, 'left', c.left, 'm', c.meters, 'tgt', Math.round(tx), Math.round(tz), 'cur', curS && curS.axis, 'hint', hintS && hintS.axis);
    if (c.job !== 'drop') { out.endJob = c.job; break; }
    if (c.left != null && c.left < 10) { out.reached = true; break; }
    if (alongX && Math.abs(dx) < 6) lockAxis = 'z';
  }
  out.elapsedS = t;
  const fin = await p.evaluate(() => {
    const q = window.__qa;
    ['ArrowUp', 'ArrowLeft', 'ArrowRight'].forEach((code) => window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })));
    const s0 = q.state(); const g = q.goal(); const card = document.getElementById('ct4card');
    let stalls = null; try { stalls = window.__ct4 && window.__ct4.stalls ? window.__ct4.stalls() : null; } catch (e) {}
    q.step(120, 333);
    const s1 = q.state();
    return { jobEnd: s0.job, leftM: g ? Math.round(Math.hypot(g.x - s0.x, g.z - s0.z)) : 0, meters: Math.round(s0.meters), fare: s0.fare, money: s0.money, card: card ? (card.innerText || '').replace(/\n+/g, ' | ').slice(0, 230) : null, jobAfter: s1.job, moneyAfter: s1.money, stalls };
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  out.finish = fin;
  console.log('FINISH', JSON.stringify(fin));
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
