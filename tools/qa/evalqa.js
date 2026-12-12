'use strict';
/* qa4/evalqa.js — ينفّذ تعبير JS داخل الصفحة على مسار QA ويرجع الناتج JSON */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const EXPR = process.argv[3];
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
  const v = await p.evaluate((expr) => { try { const f = new Function('q', 'return (' + expr + ');'); const r = f(window.__qa); return { ok: true, v: r === undefined ? null : r }; } catch (e) { return { ok: false, err: String(e && e.message || e).slice(0, 160) }; } }, EXPR).catch((e) => ({ ok: false, err: 'eval:' + String(e.message).slice(0, 100) }));
  console.log(JSON.stringify({ build: await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } }).catch(() => null), v, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
