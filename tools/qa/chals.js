'use strict';
/* qa4/chals.js — يقرا شاشة التحديات من الـDOM ويسجّل لكل تحدٍ: العنوان، الوصف، الجايزة، وأي أفضل نتيجة معروضة.
 * node qa4/chals.js [expectedBuild]
 */
const https = require('https'), puppeteer = require('puppeteer-core');
const get = (u) => new Promise((res, rej) => https.get(u, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(Buffer.concat(c).toString())); }).on('error', rej));
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 800 });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await p.goto(GAME + '?k=' + KEY + '&v=ct&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 120; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(2000);
  const out = { build: await p.evaluate(() => window.__ct4.build) };
  if (EXPECT && out.build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build: out.build })); await b.close(); process.exit(1); }
  await p.evaluate(() => { try { window.__ct4.lobbyOpen(); } catch (e) { } }); await sleep(600);
  const btn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="chals"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), vis: r.width > 0 }; });
  if (btn && btn.vis) await p.mouse.click(btn.x, btn.y);
  await sleep(1200);
  out.chals = await p.evaluate(() => {
    const el = document.getElementById('chals');
    if (!el) return { missing: true };
    const rows = Array.from(el.querySelectorAll('.clist > *')).map((n) => ({ text: (n.textContent || '').replace(/\s+/g, ' ').trim(), html: n.innerHTML.replace(/\s+/g, ' ').slice(0, 300) }));
    const best = (document.body.innerText.match(/أفضل[^\n]{0,40}/g) || []);
    return { hidden: !!el.hidden, count: rows.length, rows, bestMentions: best, storage: (() => { try { return localStorage.getItem('cairo-taxi4.chal.v1'); } catch (e) { return null; } })() };
  });
  out.errs = errs;
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
