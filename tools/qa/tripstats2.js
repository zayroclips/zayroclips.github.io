'use strict';
/* qa4/tripstats2.js — لكل مشوار: عدد المحطات، مسافة كل محطة، المسموح، ومعامل الوقت */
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
    const row = await p.evaluate(() => {
      const q = window.__qa, out = { legs: [] };
      const hud = () => (document.body.innerText || '').replace(/\n+/g, ' | ');
      const num = (t, re) => { const m = t.match(re); return m ? Number(m[1]) : null; };
      try {
        const t0 = q.pickupTest(), s0 = q.state();
        if (!t0 || !t0.spots || !t0.spots.length) { out.error = 'مفيش زباين'; return out; }
        const sp = t0.spots.slice().sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
        q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7);
        let cur = { x: sp.x, z: sp.z };
        for (let L = 1; L <= 3; L++) {
          const g = q.goal();
          if (!g) break;
          const leg = { n: L, drop: [Math.round(g.x), Math.round(g.z)], straight: Math.round(Math.hypot(g.x - cur.x, g.z - cur.z)) };
          out.legs.push(leg);
          q.teleport(g.x, g.z, 0, 0); q.step(90, 16.7);
          cur = { x: g.x, z: g.z };
          if (q.state().job !== 'drop') break;
        }
        const h = hud();
        out.state = q.state().job;
        out.sumStraight = out.legs.reduce((a, l) => a + l.straight, 0);
        out.fare = q.state().fare;
        out.money = q.state().money;
        const card = document.getElementById('ct4card');
        out.card = card ? (card.innerText || '').replace(/\n+/g, ' | ').slice(0, 160) : null;
        out.hud = h.slice(0, 120);
      } catch (e) { out.error = String(e && e.message || e).slice(0, 120); }
      return out;
    }).catch((e) => ({ error: 'eval:' + String(e.message).slice(0, 90) }));
    rows.push(row);
    await p.evaluate(() => { try { window.__qa.step(60, 333); } catch (e) {} }).catch(() => {});
    await sleep(200);
  }
  console.log(JSON.stringify({ build, rows, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
