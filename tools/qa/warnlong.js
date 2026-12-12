'use strict';
/* qa4/warntrace.js — رصد نص الشاشة كل خطوة محاكاة لحد الإلغاء */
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
  const build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  await p.evaluate(() => { const q = window.__qa; const t0 = q.pickupTest(), s0 = q.state(); const sp = (t0.spots || []).slice().sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0]; q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7); }).catch(() => {});
  await sleep(2500);
  const res = await p.evaluate(() => {
    const q = window.__qa, out = { seq: [], marks: [] };
    const hud = () => (document.body.innerText || '').replace(/\n+/g, ' | ');
    const num = (t, re) => { const m = t.match(re); return m ? Number(m[1]) : null; };
    const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
    const h0 = hud();
    out.routeM = num(h0, /·\s*(\d+)\s*م/); out.allowedS = num(h0, /·\s*(\d+)\s*ث/); out.job0 = q.state().job;
    let last = '', lastSec = null;
    for (let i = 1; i <= 260; i++) {
      // زحف بطيء: فريم بنزين واحد كل خطوة عشان قاعدة الوقوف متضربش
      key('ArrowUp', true); q.step(1, 333); key('ArrowUp', false);
      q.step(3, 333); q.step(3, 333);
      const s = q.state(); const h = hud();
      const sec = num(h, /·\s*(\d+)\s*ث/);
      if (h !== last) { out.seq.push({ i, job: s.job, kmh: Math.round(Math.abs(s.speed) * 10) / 10, sec, h: h.slice(0, 230) }); last = h; }
      if (sec != null && sec <= 40 && sec !== lastSec) { out.marks.push({ i, sec, job: s.job, h: h.slice(0, 230) }); lastSec = sec; }
      if (s.job !== 'drop') { out.cancelAt = i; out.jobEnd = s.job; out.hudEnd = h.slice(0, 200); break; }
    }
    return out;
  }).catch((e) => ({ error: String(e.message).slice(0, 100) }));
  console.log(JSON.stringify({ build, res, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
