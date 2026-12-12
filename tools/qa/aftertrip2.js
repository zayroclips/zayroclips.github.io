'use strict';
/* qa4/aftertrip2.js — هل الكارت بيتقفل والحالة بترجع idle؟ */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('[data-mode="play"]'))).catch(() => false)) break; }
  await sleep(700);
  const play = await p.evaluate(() => { const el = document.querySelector('[data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (play) await p.mouse.click(play.x, play.y);
  await sleep(1500);
  const ip = await p.evaluate(() => { const el = document.getElementById('intro'); if (!el) return null; const bt = el.querySelector('button'); if (!bt) return null; const r = bt.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(800); }
  const res = await p.evaluate(() => {
    const q = window.__qa, o = {};
    try {
      const t0 = q.pickupTest();
      const sp = ((t0 && t0.spots) || [])[0];
      q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7);
      const g = q.goal();
      if (g) { q.teleport(g.x, g.z, 0, 0); for (let i = 0; i < 120 && q.state().job !== 'done'; i++) q.step(1, 167); }
      q.step(120, 167);
      const c = document.getElementById('ct4card');
      o.cardW = c ? Math.round(c.getBoundingClientRect().width) : 0;
      o.btn = c ? [...c.querySelectorAll('button')].map((x) => (x.textContent || '').trim()) : [];
    } catch (e) { o.error = String(e.message).slice(0, 100); }
    return o;
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  const snap = () => p.evaluate(() => {
    const q = window.__qa;
    const c = document.getElementById('ct4card'); const cr = c ? c.getBoundingClientRect() : null;
    const pn = document.getElementById('paxPanel'); const pr = pn ? pn.getBoundingClientRect() : null;
    const it = document.getElementById('intro'); const ir = it ? it.getBoundingClientRect() : null;
    return { job: q.state().job, goal: !!q.goal(), card: cr ? Math.round(cr.width) : 0, panel: pr ? Math.round(pr.width) : 0, intro: ir ? Math.round(ir.width) : 0 };
  }).catch(() => null);
  const log = [];
  log.push({ t: 0, ...(await snap()) });
  const okBtn = await p.evaluate(() => { const c = document.getElementById('ct4card'); if (!c) return null; const bt = [...c.querySelectorAll('button')].find((x) => /تمام/.test(x.textContent || '')); if (!bt) return null; const r = bt.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (okBtn) await p.mouse.click(okBtn.x, okBtn.y).catch(() => {});
  for (let i = 1; i <= 8; i++) { await sleep(1000); log.push({ t: i, ...(await snap()) }); }
  const domClick = await p.evaluate(() => { const c = document.getElementById('ct4card'); if (!c) return 'no-card'; const bt = [...c.querySelectorAll('button')].find((x) => /تمام/.test(x.textContent || '')); if (!bt) return 'no-btn'; bt.click(); return 'clicked'; }).catch((e) => 'err ' + e.message.slice(0, 40));
  for (let i = 9; i <= 12; i++) { await sleep(1000); log.push({ t: i, ...(await snap()) }); }
  console.log(JSON.stringify({ res, okBtn: !!okBtn, domClick, log }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
