'use strict';
/* qa4/drive6.js — مشوار حقيقي على شارع واحد: بنزين فيزيا + تصحيح جانبي بسيط، بدون لفّات */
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
  const out = { log: [], errs, tries: [] };
  out.build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  // اختار مشوار على نفس الشارع (محور x) واقف على الأسفلت
  let start = null;
  for (let k = 0; k < 3; k++) {
    const s = await p.evaluate(() => {
      const q = window.__qa;
      const t = q.pickupTest(), s0 = q.state();
      const spots = (t && t.spots) || [];
      if (!spots.length) return { error: 'مفيش زباين' };
      const sp = spots.slice().sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
      q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7);
      const g = q.goal();
      const t2 = (document.body.innerText || '').replace(/\n+/g, ' | ');
      const stName = (t2.split(' | ')[0] || '').trim();
      let street = null; try { const x = q.streetByName(stName); if (x) street = { axis: x.axis, c: x.c, w: x.w }; } catch (e) {}
      const num = (re) => { const m = t2.match(re); return m ? Number(m[1]) : null; };
      return { job: q.state().job, pickup: [Math.round(sp.x), Math.round(sp.z)], drop: g ? [Math.round(g.x), Math.round(g.z)] : null, street, hud: t2.slice(0, 140), routeM: num(/·\s*(\d+)\s*م/), allowedS: num(/·\s*(\d+)\s*ث/) };
    }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
    out.tries.push({ drop: s.drop, street: s.street });
    console.log('TRY', k, JSON.stringify({ drop: s.drop, street: s.street, routeM: s.routeM, allowedS: s.allowedS }));
    if (s.drop && s.street && s.street.axis === 'x' && Math.abs(s.drop[1] - s.street.c) < 8 && Math.abs(s.pickup[1] - s.street.c) < 8) { start = s; break; }
    await p.evaluate(() => { try { window.__qa.step(60, 333); } catch (e) {} }).catch(() => {});
    await sleep(200);
  }
  out.start = start;
  if (!start) { console.log(JSON.stringify(out, null, 1)); await b.close(); return; }
  console.log('START', JSON.stringify(start));
  const lane = start.street.c;
  const key = (g, s) => p.evaluate((g, s) => { const k = (c, d) => window.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, bubbles: true })); k('ArrowUp', g); k('ArrowLeft', s === 1); k('ArrowRight', s === -1); }, g, s);
  const chunk = (secs) => p.evaluate((secs) => {
    const q = window.__qa; for (let i = 0; i < secs; i++) q.step(3, 333);
    const s = q.state(), g = q.goal();
    return { job: s.job, x: Math.round(s.x * 10) / 10, z: Math.round(s.z * 10) / 10, heading: Math.round(s.heading * 100) / 100, speed: Math.round(Math.abs(s.speed) * 10) / 10, meters: Math.round(s.meters), left: g ? Math.round(Math.hypot(g.x - s.x, g.z - s.z)) : null, gx: g ? g.x : null };
  }, secs).catch((e) => ({ error: 'eval:' + e.message.slice(0, 60) }));
  let t = 0, steer = 0;
  const CAP = Math.min((start.allowedS || 120) + 15, 200);
  await key(true, 0);
  while (t < CAP) {
    const c = await chunk(3);
    if (c.error) { out.err = c.error; break; }
    t += 3;
    out.log.push({ t, job: c.job, kmh: c.speed, left: c.left, m: c.meters, z: c.z, h: c.heading });
    console.log('P', t, c.job, 'kmh', c.speed, 'left', c.left, 'm', c.meters, 'z', c.z, 'h', c.heading);
    if (c.job !== 'drop') { out.endJob = c.job; break; }
    if (c.left != null && c.left < 8) { out.reached = true; break; }
    // تصحيح جانبي لو خرج عن الشارع
    if (Math.abs(c.z - lane) > 4) {
      await p.evaluate((x, z) => { try { window.__qa.teleport(x, z, 0, 0); } catch (e) {} }, c.x, lane).catch(() => {});
      out.nudges = (out.nudges || 0) + 1;
    }
    const dir = c.gx != null && c.gx < c.x ? -1 : 1;
    await key(TARGET_KMH === 0 || c.speed < TARGET_KMH + 3, 0);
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
