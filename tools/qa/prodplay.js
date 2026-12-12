'use strict';
/* qa4/prodplay.js — مشوار كامل على اللينك العادي بالسواقة الحقيقية، وبعدين نشوف البانل */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2] || 'https://zayroclips.github.io/cairo-taxi/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(6000);
  const play = await p.evaluate(() => { const el = document.querySelector('[data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (play) await p.mouse.click(play.x, play.y);
  await sleep(2500);
  const ip = await p.evaluate(() => { const el = document.getElementById('intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(2000); }
  const read = () => p.evaluate(() => {
    const t = (document.body.innerText || '').replace(/\n+/g, ' | ');
    const dm = t.match(/·\s*(\d+)\s*م/);
    const panel = document.getElementById('paxPanel');
    const pr = panel ? panel.getBoundingClientRect() : null;
    const rows = panel ? [...panel.children].filter((c) => c.getBoundingClientRect().width > 40).length : 0;
    const card = document.getElementById('ct4card');
    return { t: t.slice(0, 200), dist: dm ? Number(dm[1]) : null, panelW: pr ? Math.round(pr.width) : 0, rows, card: card && card.getBoundingClientRect().width > 50 ? (card.innerText || '').replace(/\n+/g, ' | ').slice(0, 160) : null };
  }).catch(() => null);
  const log = [];
  log.push({ step: 'city', ...(await read()) });
  // اختار أول زبون
  const row = await p.evaluate(() => { const pn = document.getElementById('paxPanel'); if (!pn) return null; const kid = [...pn.children].find((c) => c.getBoundingClientRect().width > 40); if (!kid) return null; const r = kid.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; });
  if (row) { await p.mouse.click(row.x, row.y); await sleep(1500); }
  log.push({ step: 'chosen', ...(await read()) });
  const key = (c, d) => p.evaluate((c, d) => window.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, bubbles: true })), c, d).catch(() => {});
  let last = null, dir = 1, bad = 0;
  await key('ArrowUp', true);
  for (let i = 0; i < 120; i++) {
    await sleep(500);
    const s = await read();
    if (!s) continue;
    if (s.card) { log.push({ i, step: 'card', ...s }); break; }
    if (i % 8 === 0) log.push({ i, ...s });
    if (s.dist != null && last != null) {
      if (s.dist > last + 1) bad++; else if (s.dist < last - 1) bad = 0;
      if (bad >= 2) { dir = -dir; bad = 0; }
    }
    if (s.dist != null) last = s.dist;
    await key(dir > 0 ? 'ArrowLeft' : 'ArrowRight', true);
    if (i % 2 === 0) await key(dir > 0 ? 'ArrowLeft' : 'ArrowRight', false);
  }
  await key('ArrowUp', false);
  await p.screenshot({ path: '/downloads/prod-drive-end.png' });
  const endState = await read();
  log.push({ step: 'drive-end', ...endState });
  // لو الكارت ظهر: دوس «تمام» واستنى 5 ثواني وشوف البانل
  let afterCard = null;
  if (endState.card) {
    const ok = await p.evaluate(() => { const c = document.getElementById('ct4card'); if (!c) return null; const btn = [...c.querySelectorAll('button')].find((x) => /تمام|تم/.test(x.textContent || '')); if (!btn) return null; const r = btn.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    if (ok) { await p.mouse.click(ok.x, ok.y); await sleep(5000); afterCard = await read(); log.push({ step: 'after-card-5s', ...afterCard }); await p.screenshot({ path: '/downloads/prod-panel-after.png' }); }
  }
  console.log(JSON.stringify({ url: URL_, log, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
