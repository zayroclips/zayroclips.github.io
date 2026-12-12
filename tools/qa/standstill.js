'use strict';
/* qa4/standstill.js — الزبون راكب والعربية واقفة فعلاً (مفيش أي مفتاح): العدّاد، التحذير، الإلغاء */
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
  await sleep(700);
  const pt = await p.evaluate(() => { const l = document.querySelector('#lobby [data-mode="play"]'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (pt) await p.mouse.click(pt.x, pt.y);
  await sleep(1000);
  const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(700); }
  const out = { build: null, log: [], errs };
  out.build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  await p.evaluate(() => { const q = window.__qa; const t0 = q.pickupTest(), s0 = q.state(); const sp = (t0.spots || []).slice().sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0]; q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7); }).catch(() => {});
  await sleep(2500);
  const h0 = await p.evaluate(() => { const q = window.__qa, hud = (document.body.innerText || '').replace(/\n+/g, ' | '); const num = (t, re) => { const m = t.match(re); return m ? Number(m[1]) : null; }; return { hud: hud.slice(0, 170), routeM: num(hud, /·\s*(\d+)\s*م/), allowedS: num(hud, /·\s*(\d+)\s*ث/), job: q.state().job }; }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  out.start = h0;
  console.log('START', JSON.stringify(h0));
  let t = 0;
  while (t < 100) {
    const c = await p.evaluate(() => { const q = window.__qa; for (let i = 0; i < 5; i++) q.step(3, 333); const s = q.state(); const hud = (document.body.innerText || '').replace(/\n+/g, ' | '); return { job: s.job, kmh: Math.round(Math.abs(s.speed) * 10) / 10, m: Math.round(s.meters), money: s.money, hud: hud.slice(0, 150) }; }).catch((e) => ({ error: String(e.message).slice(0, 60) }));
    if (c.error) { out.err = c.error; break; }
    t += 5;
    out.log.push({ t, job: c.job, kmh: c.kmh, m: c.m, hud: c.hud });
    console.log('T', t, c.job, c.kmh, '|', c.hud.slice(0, 110));
    if (c.job !== 'drop') break;
  }
  const fin = await p.evaluate(() => { const q = window.__qa; const s = q.state(); return { job: s.job, money: s.money, meters: Math.round(s.meters), hud: (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 170) }; }).catch(() => null);
  out.finish = fin;
  console.log('FINISH', JSON.stringify(fin));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
