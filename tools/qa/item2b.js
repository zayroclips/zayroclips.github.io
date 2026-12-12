'use strict';
/* qa4/item2.js — مشوار كامل ثم «تمام» ثم 5 ثواني: البانل فيه زبون؟ */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2]; const TAG = process.argv[3] || 'item2';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('[data-mode="play"]'))).catch(() => false)) break; }
  await sleep(600);
  const build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  const clickEl = async (pred) => {
    const box = await p.evaluate((predSrc) => {
      const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 10 && r.height > 10 && cs.display !== 'none' && cs.visibility !== 'hidden' && cs.pointerEvents !== 'none'; };
      const f = new Function('vis', 'return ' + predSrc);
      const el = [...document.querySelectorAll('button,[data-mode],a,div[role="button"]')].find((x) => vis(x) && f(vis)(x));
      if (!el) return null; const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, t: (el.textContent || '').trim().slice(0, 24), mode: el.getAttribute('data-mode') };
    }, pred).catch(() => null);
    if (box) await p.mouse.click(box.x, box.y).catch(() => {});
    return box;
  };
  const steps = {};
  steps.play = await clickEl("(el)=>el.getAttribute && el.getAttribute('data-mode')==='play'");
  // استنى intro تظهر ودوسها
  let ib = null;
  for (let i = 0; i < 40 && !ib; i++) { await sleep(400); ib = await p.evaluate(() => { const i2 = document.getElementById('intro'); if (!i2 || i2.getBoundingClientRect().width < 10) return null; const bt = [...i2.querySelectorAll('button')].find((x) => x.getBoundingClientRect().width > 10); if (!bt) return null; const r = bt.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, t: (bt.textContent || '').trim() }; }).catch(() => null); }
  if (ib) await p.mouse.click(ib.x, ib.y).catch(() => {});
  steps.intro = ib;
  await sleep(700);
  steps.city = await clickEl("(el)=>/ادخل المدينة|ادخل/.test(el.textContent||'')");
  // استنى زباين
  let waiting = 0;
  for (let i = 0; i < 40; i++) { await sleep(500); waiting = await p.evaluate(() => { try { return (window.__ct4.waiting() || []).length; } catch (e) { return -1; } }).catch(() => -1); if (waiting > 0) break; }
  steps.waiting = waiting;
  const trip = await p.evaluate(() => {
    const q = window.__qa, o = {};
    try {
      const wl = window.__ct4.waiting() || [];
      const s0 = q.state();
      const c0 = wl.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
      if (!c0) { o.error = 'مفيش زبون'; return o; }
      o.pick = { type: c0.type, typeId: c0.typeId, fareMul: c0.fareMul };
      try { window.__ct4.pax().choose(c0.id); } catch (e) { o.chooseErr = String(e.message).slice(0, 60); }
      const L = (window.__ct4.pax() || {}).list || [];
      const ch = L[0] || null; o.panelFare = ch ? ch.fare : null; o.road = ch ? ch.road : null;
      q.teleport(c0.x, c0.z, 0, 0); q.step(140, 16.7);
      o.jobAfterBoard = q.state().job;
      const g = q.goal(); if (!g) { o.error = 'مفيش وجهة'; return o; }
      o.dest = { x: Math.round(g.x), z: Math.round(g.z) };
      q.teleport(g.x, g.z, 0, 0);
      for (let i = 0; i < 200 && q.state().job !== 'done'; i++) q.step(1, 167);
      q.step(120, 167);
      o.job = q.state().job; o.money0 = q.state().money;
      const card = document.getElementById('ct4card');
      o.cardW = card ? Math.round(card.getBoundingClientRect().width) : 0;
      o.cardText = card ? (card.innerText || '').replace(/\n+/g, ' | ').slice(0, 220) : null;
    } catch (e) { o.error = String(e.message).slice(0, 120); }
    return o;
  }).catch((e) => ({ error: 'eval ' + String(e.message).slice(0, 80) }));
  const okBtn = await p.evaluate(() => { const c = document.getElementById('ct4card'); if (!c) return null; const bt = [...c.querySelectorAll('button')].find((x) => /تمام/.test(x.textContent || '')); if (!bt) return null; const r = bt.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (okBtn) await p.mouse.click(okBtn.x, okBtn.y).catch(() => {});
  const snap = () => p.evaluate(() => {
    const q = window.__qa;
    const pn = document.getElementById('paxPanel'); const pr = pn ? pn.getBoundingClientRect() : null;
    const kids = pn ? [...pn.children] : []; const rows = kids.filter((c) => c.getBoundingClientRect().height > 20).length; const kb = kids.map((c) => { const r = c.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); }).slice(0, 3);
    const txt = pn ? (pn.innerText || '').replace(/\n+/g, ' | ').slice(0, 200) : '';
    const it = document.getElementById('intro'); const ir = it ? it.getBoundingClientRect() : null;
    const cd = document.getElementById('ct4card'); const cr = cd ? cd.getBoundingClientRect() : null;
    return { job: q.state().job, goal: !!q.goal(), panelW: pr ? Math.round(pr.width) : 0, rows, kb, txt, intro: ir ? Math.round(ir.width) : 0, card: cr ? Math.round(cr.width) : 0 };
  }).catch(() => null);
  const log = [];
  for (let s = 1; s <= 5; s++) { await sleep(1000); log.push({ s, ...(await snap()) }); await p.screenshot({ path: `/downloads/${TAG}-after5.png` }).catch(() => {}); }
  console.log(JSON.stringify({ build, steps, trip, okBtn: !!okBtn, log, errs }, null, 1));
  await b.close().catch(() => {});
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
