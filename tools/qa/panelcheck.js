'use strict';
/* qa4/panelcheck.js — على اللينك العادي: البانل ظاهر؟ كام صف؟ __ct4 فيه كام مفتاح؟ */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 120; i++) { await sleep(300); if (await p.evaluate(() => !!document.querySelector('#lobby')).catch(() => false)) break; }
  await sleep(1000);
  const before = await p.evaluate(() => {
    const q = window.__qa ? Object.keys(window.__qa).length : 0;
    const ct = window.__ct4 ? Object.keys(window.__ct4) : null;
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id).filter((x) => /panel|pax|job|hud|sheet|type/i.test(x));
    const cand = ids.map((id) => { const e = document.getElementById(id); const r = e.getBoundingClientRect(); return { id, w: Math.round(r.width), h: Math.round(r.height), rows: e.children.length, txt: (e.innerText || '').replace(/\n+/g, ' | ').slice(0, 120) }; });
    return { qaKeys: q, ct4Keys: ct ? ct.length : null, ct4Names: ct ? ct.slice(0, 20) : null, cand, gate: !!document.querySelector('#gate'), lobby: !!document.querySelector('#lobby') };
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  const pt = await p.evaluate(() => { const l = document.querySelector('#lobby [data-mode="play"]'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (pt) await p.mouse.click(pt.x, pt.y);
  await sleep(1500);
  const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(1200); }
  const after = await p.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id).filter((x) => /panel|pax|job|hud|sheet|type/i.test(x));
    const cand = ids.map((id) => { const e = document.getElementById(id); const r = e.getBoundingClientRect(); return { id, w: Math.round(r.width), h: Math.round(r.height), rows: e.children.length, txt: (e.innerText || '').replace(/\n+/g, ' | ').slice(0, 160) }; });
    return { cand, hudText: (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 300) };
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  // لو البانل ظاهر: اضغط أول صف وقارن نص الحالة
  const panel = await p.evaluate(() => {
    const el = document.getElementById('paxPanel');
    if (!el) return { found: false };
    const r = el.getBoundingClientRect();
    const rows = [...el.querySelectorAll('*')].filter((x) => { const b = x.getBoundingClientRect(); return b.width > 40 && b.height > 18 && (x.children.length === 0 || x.tagName === 'BUTTON'); });
    return { found: true, w: Math.round(r.width), h: Math.round(r.height), vis: getComputedStyle(el).display + '/' + getComputedStyle(el).visibility, rowCount: rows.length, rows: rows.slice(0, 8).map((x) => { const b = x.getBoundingClientRect(); return { t: (x.innerText || '').trim().slice(0, 40), x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2), w: Math.round(b.width) }; }), jobBefore: (document.getElementById('job') || {}).innerText };
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  let clickRes = null;
  if (panel && panel.rows && panel.rows.length) {
    const r0 = panel.rows[0];
    await p.mouse.click(r0.x, r0.y).catch(() => {});
    await sleep(1500);
    clickRes = await p.evaluate(() => ({ jobAfter: (document.getElementById('job') || {}).innerText, hud: (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 200) })).catch(() => null);
  }
  console.log(JSON.stringify({ url: URL_, before, after, panel, clickRes, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
