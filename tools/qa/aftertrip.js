'use strict';
/* qa4/aftertrip.js — بعد الكارت: دوس «تمام» واستنى 5 ثواني وشوف البانل والوجهة */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('[data-mode="play"]'))).catch(() => false)) break; }
  await sleep(700);
  const play = await p.evaluate(() => { const el = document.querySelector('[data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (play) await p.mouse.click(play.x, play.y);
  await sleep(1500);
  const ip = await p.evaluate(() => { const el = document.getElementById('intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(800); }
  const res = await p.evaluate(() => {
    const q = window.__qa, o = {};
    try {
      const t0 = q.pickupTest(), s0 = q.state();
      const sp = ((t0 && t0.spots) || [])[0];
      if (!sp) { o.error = 'مفيش زباين'; return o; }
      q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7);
      const g = q.goal();
      if (g) { q.teleport(g.x, g.z, 0, 0); for (let i = 0; i < 120 && q.state().job !== 'done'; i++) q.step(1, 167); }
      q.step(120, 167);
      const card = document.getElementById('ct4card');
      o.cardShown = !!(card && card.getBoundingClientRect().width > 50);
      o.jobAtCard = q.state().job;
      o.goalAtCard = !!q.goal();
    } catch (e) { o.error = String(e.message).slice(0, 100); }
    return o;
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  await sleep(500);
  const okBtn = await p.evaluate(() => { const c = document.getElementById('ct4card'); if (!c) return null; const btn = [...c.querySelectorAll('button')].find((x) => /تمام|تم|موافق/.test(x.textContent || '')); if (!btn) return null; const r = btn.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, t: (btn.textContent || '').trim() }; });
  if (okBtn) { await p.mouse.click(okBtn.x, okBtn.y).catch(() => {}); }
  const rows = [];
  for (let i = 0; i < 6; i++) {
    await sleep(1000);
    const s = await p.evaluate(() => {
      const q = window.__qa;
      const pn = document.getElementById('paxPanel'); const pr = pn ? pn.getBoundingClientRect() : null;
      const i2 = document.getElementById('intro'); const ir = i2 ? i2.getBoundingClientRect() : null;
      return { job: q.state().job, goal: !!q.goal(), panel: pr ? Math.round(pr.width) : 0, rows: pn ? [...pn.children].filter((c) => c.getBoundingClientRect().width > 40).length : 0, intro: ir ? Math.round(ir.width) : 0 };
    }).catch(() => null);
    rows.push({ t: i + 1, ...s });
  }
  console.log(JSON.stringify({ res, okBtn, rows, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
