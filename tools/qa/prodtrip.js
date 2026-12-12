'use strict';
/* qa4/prodtrip.js — مشوار حقيقي على اللينك العادي (من غير أي hook): سواقة بمفاتيح + تغذية راجعة من نص الشاشة */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2] || 'https://zayroclips.github.io/cairo-taxi/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 120; i++) { await sleep(300); if (await p.evaluate(() => !!document.querySelector('#lobby')).catch(() => false)) break; }
  await sleep(1200);
  const log = [];
  const shot = async (name) => { try { await p.screenshot({ path: '/downloads/prod-' + name + '.png' }); } catch (e) {} };
  const state = () => p.evaluate(() => {
    const t = (document.body.innerText || '').replace(/\n+/g, ' | ');
    const dist = (t.match(/·\s*(\d+)\s*م/) || [])[1];
    const panel = document.getElementById('paxPanel');
    const pr = panel ? panel.getBoundingClientRect() : null;
    const rows = panel ? [...panel.children].filter((c) => c.getBoundingClientRect().width > 40).length : 0;
    const card = document.getElementById('ct4card');
    return { txt: t.slice(0, 220), dist: dist ? Number(dist) : null, panel: pr ? { w: Math.round(pr.width), rows } : null, card: card ? (card.innerText || '').replace(/\n+/g, ' | ').slice(0, 200) : null };
  }).catch(() => null);
  // ادخل المدينة
  const pt = await p.evaluate(() => { const l = document.querySelector('[data-mode="play"]'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (pt) await p.mouse.click(pt.x, pt.y);
  await sleep(1500);
  const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(1500); }
  await shot('01-city');
  const s0 = await state(); log.push({ phase: 'city', ...s0 });
  // اختار زبون من البانل
  const row = await p.evaluate(() => { const pn = document.getElementById('paxPanel'); if (!pn) return null; const kid = [...pn.children].find((c) => c.getBoundingClientRect().width > 40); if (!kid) return null; const r = kid.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; }).catch(() => null);
  if (row) { await p.mouse.click(row.x, row.y).catch(() => {}); await sleep(1500); }
  log.push({ phase: 'after-choose', ...(await state()) });
  // سواقة: بنزين + تعديل الدركسيون بالتجربة
  const key = (c, d) => p.evaluate((c, d) => window.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, bubbles: true })), c, d).catch(() => {});
  let lastD = null, dir = 1, bad = 0;
  await key('ArrowUp', true);
  for (let i = 0; i < 90; i++) {
    await sleep(700);
    const s = await state();
    if (!s) continue;
    if (i % 6 === 0) log.push({ i, ...s });
    if (s.card) { log.push({ i, phase: 'card', card: s.card }); break; }
    if (s.dist != null) {
      if (lastD != null) {
        if (s.dist > lastD + 1) { bad++; } else if (s.dist < lastD - 1) { bad = 0; }
        if (bad >= 2) { dir = -dir; bad = 0; await key(dir > 0 ? 'ArrowRight' : 'ArrowLeft', false); }
      }
      lastD = s.dist;
    }
    await key(dir > 0 ? 'ArrowLeft' : 'ArrowRight', true);
    if (i % 3 === 0) await key(dir > 0 ? 'ArrowLeft' : 'ArrowRight', false);
  }
  await key('ArrowUp', false);
  await shot('02-after-drive');
  const sEnd = await state(); log.push({ phase: 'end', ...sEnd });
  // استنى 7 ثواني وشوف البانل
  await sleep(7000);
  const sWait = await state(); log.push({ phase: 'after-7s', ...sWait });
  await shot('03-panel-after');
  console.log(JSON.stringify({ url: URL_, log, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
