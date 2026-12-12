'use strict';
/* qa4/panel3.js — تحقق البانل مع ختم كاش + الباندل المسير + بروفايل نضيف */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--disable-application-cache'] });
  const p = await b.newPage();
  await p.setCacheEnabled(false);
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; const bundles = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  p.on('response', (r) => { const u = r.url(); if (/bundle|version\.json/.test(u)) bundles.push({ u: u.split('/').slice(-1)[0].slice(0, 40), s: r.status() }); });
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 120; i++) { await sleep(300); if (await p.evaluate(() => !!document.querySelector('#lobby')).catch(() => false)) break; }
  await sleep(800);
  const meta = await p.evaluate(async () => {
    let ver = null; try { ver = await (await fetch('version.json?x=' + Date.now())).json(); } catch (e) { ver = 'err'; }
    const s = document.querySelector('script[src*="bundle"]');
    return { ver, scriptSrc: s ? s.getAttribute('src') : null, ls: Object.keys(localStorage), ct4: window.__ct4 ? Object.keys(window.__ct4) : null, qa: window.__qa ? Object.keys(window.__qa).length : 0 };
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  const snap = () => p.evaluate(() => {
    const g = (id) => { const e = document.getElementById(id); if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); const rows = [...e.children].map((c) => ({ t: (c.innerText || '').trim().slice(0, 30), w: Math.round(c.getBoundingClientRect().width), h: Math.round(c.getBoundingClientRect().height) })); return { w: Math.round(r.width), h: Math.round(r.height), display: cs.display, n: e.children.length, rows: rows.slice(0, 8), txt: (e.innerText || '').replace(/\n+/g, ' | ').slice(0, 140) }; };
    return { paxPanel: g('paxPanel'), paxToggle: g('paxToggle'), job: (document.getElementById('job') || {}).innerText };
  }).catch((e) => ({ error: String(e.message).slice(0, 60) }));
  const atLobby = await snap();
  const pt = await p.evaluate(() => { const l = document.querySelector('#lobby [data-mode="play"]'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (pt) await p.mouse.click(pt.x, pt.y);
  await sleep(1500);
  const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(1200); }
  const afterPlay = await snap();
  await sleep(8000);
  const later = await snap();
  let clicked = null;
  const panelNow = later.paxPanel && later.paxPanel.rows && later.paxPanel.rows.find((r) => r.w > 40 && r.h > 16);
  if (panelNow) {
    const pos = await p.evaluate(() => { const e = document.getElementById('paxPanel'); const kids = [...e.children].filter((c) => c.getBoundingClientRect().width > 40 && c.getBoundingClientRect().height > 16); if (!kids.length) return null; const r = kids[0].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
    if (pos) { await p.mouse.click(pos.x, pos.y).catch(() => {}); await sleep(1800); clicked = await snap(); }
  }
  console.log(JSON.stringify({ url: URL_, meta, bundles, atLobby, afterPlay, later, clicked, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
