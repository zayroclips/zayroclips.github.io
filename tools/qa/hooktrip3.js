'use strict';
/* qa4/hooktrip3.js — مشوار بنقاط طريق على الشوارع عبر __qa.driveTo (إطارات حقيقية) */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const KMH = Number(process.argv[3] || 30);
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
  const out = { kmh: KMH, log: [], errs };
  out.build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  // فحص سريع للهوك
  const s0 = await p.evaluate(() => { const q = window.__qa; try { q.driveTo(-8, 140, 22); } catch (e) {} return q.pos ? q.pos() : null; }).catch(() => null);
  await sleep(4000);
  const s1 = await p.evaluate(() => { const q = window.__qa; const r = q.pos ? q.pos() : null; try { q.stopDrive(); } catch (e) {} return r; }).catch(() => null);
  out.hookSanity = { before: s0, after: s1 };
  console.log('SANITY', JSON.stringify(out.hookSanity));
  // مشوار
  const start = await p.evaluate(() => {
    const q = window.__qa; const t = q.pickupTest(), st = q.state();
    if (!t || !t.spots || !t.spots.length) return { error: 'مفيش زباين' };
    const sp = t.spots.slice().sort((a, b) => Math.hypot(a.x - st.x, a.z - st.z) - Math.hypot(b.x - st.x, b.z - st.z))[0];
    q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7);
    const g = q.goal();
    return { job: q.state().job, pickup: [Math.round(sp.x), Math.round(sp.z)], drop: g ? [Math.round(g.x), Math.round(g.z)] : null };
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  await sleep(2200);
  const hud = await p.evaluate(() => { const t = (document.body.innerText || '').replace(/\n+/g, ' | '); const num = (re) => { const m = t.match(re); return m ? Number(m[1]) : null; }; return { hud: t.slice(0, 130), routeM: num(/·\s*(\d+)\s*م/), allowedS: num(/·\s*(\d+)\s*ث/) }; }).catch(() => ({}));
  Object.assign(start, hud); out.start = start;
  console.log('START', JSON.stringify(start));
  if (!start.drop) { console.log(JSON.stringify(out, null, 1)); await b.close(); return; }
  const nav = () => p.evaluate(() => {
    const q = window.__qa, t = (document.body.innerText || '').replace(/\n+/g, ' | ');
    const num = (re) => { const m = t.match(re); return m ? Number(m[1]) : null; };
    const cur = (t.split(' | ')[0] || '').trim();
    const m = t.match(/لف\s*(شمال|يمين)\s*·\s*([^|·]+)/);
    const hintName = m ? m[2].trim() : null;
    const so = (n) => { try { const x = q.streetByName(n); return x ? { axis: x.axis, c: x.c } : null; } catch (e) { return null; } };
    const s = q.state(); const g = q.goal();
    return { job: s.job, x: Math.round(s.x * 10) / 10, z: Math.round(s.z * 10) / 10, speed: Math.round(Math.abs(s.speed) * 10) / 10, meters: Math.round(s.meters), cur, curS: so(cur), hintName, hintS: hintName ? so(hintName) : null, g: g ? [Math.round(g.x), Math.round(g.z)] : null, sec: num(/·\s*(\d+)\s*ث/) };
  }).catch((e) => ({ error: String(e.message).slice(0, 60) }));
  let t = 0, lastTarget = null, stuckCount = 0;
  while (t < 110) {
    const c = await nav();
    if (c.error) { out.err = c.error; break; }
    out.log.push({ t, ...c });
    console.log('P', t, c.job, 'kmh', c.speed, 'cur', c.curS && c.curS.axis, 'hint', c.hintS && c.hintS.axis, 'pos', c.x, c.z, 'goal', c.g, 'sec', c.sec);
    if (c.job !== 'drop') { out.endJob = c.job; break; }
    // فك التعليق: لو واقف بره منتصف الشارع، ارجعه على الأسفلت
    if (c.speed < 2) stuckCount++; else stuckCount = 0;
    if (stuckCount >= 2 && c.curS) {
      await p.evaluate((x, z) => { try { window.__qa.teleport(x, z, 0, 0); } catch (e) {} }, c.x, c.curS.c).catch(() => {});
      stuckCount = 0; out.nudges = (out.nudges || 0) + 1; lastTarget = null;
      console.log('NUDGE', c.x, c.curS.c);
    }
    if (!c.g) break;
    const left = Math.hypot(c.g[0] - c.x, c.g[1] - c.z);
    if (left < 8) { out.reached = true; break; }
    let tx = c.g[0], tz = c.g[1];
    // نقاط طريق على شبكة الشوارع: الأول تقاطع عمودي على الشارع الحالي، بعدين الوجهة
    const snap = (v) => Math.round(v / 10) * 10;
    const ix = snap(c.g[0]);
    if (c.curS && c.curS.axis === 'x') {
      if (Math.abs(c.x - ix) > 8) { tx = ix; tz = c.curS.c; } else { tx = ix; tz = c.g[1]; }
    } else if (c.curS && c.curS.axis === 'z') {
      if (Math.abs(c.z - c.g[1]) > 8) { tx = c.curS.c; tz = snap(c.g[1]); } else { tx = c.g[0]; tz = snap(c.g[1]); }
    }
    // هدف قريب (20م) في اتجاه نقطة الطريق — عشان التوجيه ما يتجاوزش
    const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz) || 1;
    const nx = c.x + (dx / d) * Math.min(35, d);
    const nz = c.z + (dz / d) * Math.min(35, d);
    await p.evaluate((x, z, k) => { try { window.__qa.driveTo(x, z, k); } catch (e) {} }, nx, nz, KMH).catch(() => {});
    out.targets = (out.targets || 0) + 1;
    if (out.targets % 3 === 1) console.log('NEAR', Math.round(nx), Math.round(nz), '-> waypoint', Math.round(tx), Math.round(tz));
    await p.evaluate(() => { const q = window.__qa; for (let i = 0; i < 6; i++) q.step(1, 167); }).catch(() => {});
    t += 1;
  }
  out.elapsedS = t;
  // كمّل لحد ما المشوار يقفل عشان الكارت
  for (let k = 0; k < 25; k++) {
    const j = await p.evaluate(() => { const q = window.__qa; try { q.stopDrive(); } catch (e) {} for (let i = 0; i < 6; i++) q.step(1, 167); return q.state().job; }).catch(() => null);
    if (j === null) break;
    if (j !== 'drop') { out.closedJob = j; break; }
  }
  const fin = await p.evaluate(() => {
    const q = window.__qa; try { q.stopDrive(); } catch (e) {}
    const s0 = q.state(); const g = q.goal(); const card = document.getElementById('ct4card');
    let stalls = null; try { stalls = window.__ct4 && window.__ct4.stalls ? window.__ct4.stalls() : null; } catch (e) {}
    return { jobEnd: s0.job, leftM: g ? Math.round(Math.hypot(g.x - s0.x, g.z - s0.z)) : 0, meters: Math.round(s0.meters), fare: s0.fare, money: s0.money, card: card ? (card.innerText || '').replace(/\n+/g, ' | ').slice(0, 240) : null, stalls };
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  out.finish = fin;
  console.log('FINISH', JSON.stringify(fin));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
