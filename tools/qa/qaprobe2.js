'use strict';
/* qa4/qaprobe.js — ينادي دوال __qa بالاسم ويرجع النتيجة JSON (لا يغيّر أي شيء خارج الجلسة) */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const FNS = (process.argv[3] || 'state,pedProbe,trafficInfo').split(',');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('#lobby'))).catch(() => false)) break; }
  await sleep(800);
  await p.evaluate(() => { const l = document.querySelector('#lobby [data-mode="play"]'); if (l) { const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; } return null; }).then(async (pt) => { if (pt) await p.mouse.click(pt.x, pt.y); });
  await sleep(1200);
  await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return; const b = el.querySelector('button'); if (!b) return; const r = b.getBoundingClientRect(); window.__ip = { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => {});
  const ip = await p.evaluate(() => window.__ip || null).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(800); }
  const out = { build: null, results: {}, errs };
  out.build = await p.evaluate(() => { try { return window.__qa.state && window.__qa.state().build || null; } catch (e) { return null; } }).catch(() => null);
  for (const fn of FNS) {
    const r = await p.evaluate((f) => {
      try {
        const v = f === 'fareRun' ? window.__qa.fareRun(2) : (f === 'stalls' ? (window.__ct4 && window.__ct4.stalls ? window.__ct4.stalls() : 'missing') : window.__qa[f]());
        return { ok: true, v: v === undefined ? null : v };
      } catch (e) { return { ok: false, err: String(e && e.message || e).slice(0, 140) }; }
    }, fn).catch((e) => ({ ok: false, err: 'eval:' + String(e.message).slice(0, 80) }));
    out.results[fn] = r;
  }
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
