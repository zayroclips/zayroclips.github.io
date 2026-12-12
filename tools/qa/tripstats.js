'use strict';
/* qa4/tripstats.js — إحصاء المسموح مقابل مسافة الطريق والمستقيمة لعدة مشاوير */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const N = Number(process.argv[3] || 4);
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
  const build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  const rows = [];
  for (let k = 0; k < N; k++) {
    const st = await p.evaluate(() => {
      const q = window.__qa; const t = q.pickupTest(), s0 = q.state();
      if (!t || !t.spots || !t.spots.length) return { error: 'مفيش زباين' };
      const sp = t.spots.slice().sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
      q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7);
      return { pickup: [sp.x, sp.z], job: q.state().job };
    }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
    await sleep(2200);
    const info = await p.evaluate((pk) => {
      const q = window.__qa; const hud = (document.body.innerText || '').replace(/\n+/g, ' | ');
      const num = (t, re) => { const m = t.match(re); return m ? Number(m[1]) : null; };
      const g = q.goal(); const s = q.state();
      return { routeM: num(hud, /·\s*(\d+)\s*م/), allowedS: num(hud, /·\s*(\d+)\s*ث/), fare: num(hud, /العداد\s*(\d+)/), drop: g ? [g.x, g.z] : null, job: s.job, hud: hud.slice(0, 140) };
    }, st.pickup).catch((e) => ({ error: String(e.message).slice(0, 80) }));
    if (info.drop && st.pickup) {
      const dx = info.drop[0] - st.pickup[0], dz = info.drop[1] - st.pickup[1];
      info.straight = Math.round(Math.hypot(dx, dz));
      info.manhattan = Math.round(Math.abs(dx) + Math.abs(dz));
      info.reqKmh = info.routeM && info.allowedS ? Math.round((info.routeM / info.allowedS) * 3.6 * 10) / 10 : null;
      info.reqKmhOnManhattan = info.manhattan && info.allowedS ? Math.round((info.manhattan / info.allowedS) * 3.6 * 10) / 10 : null;
      info.ratioRouteStraight = info.routeM && info.straight ? Math.round((info.routeM / info.straight) * 100) / 100 : null;
    }
    rows.push(info);
    // اقفل المشوار عشان اللي بعده
    await p.evaluate(() => { try { window.__qa.step(60, 333); } catch (e) {} }).catch(() => {});
    await sleep(300);
  }
  console.log(JSON.stringify({ build, rows, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
