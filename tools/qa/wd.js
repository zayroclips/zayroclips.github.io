'use strict';
/* qa4/wd.js — يمنع الباندل ويقيس نص التحذير ووقته (watchdog) */
const puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/', KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.setRequestInterception(true);
  p.on('request', (r) => { const u = r.url(); if (/bundle\.[^/]+\.js/.test(u)) return r.abort().catch(() => { }); r.continue().catch(() => { }); });
  const t0 = Date.now();
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  const marks = []; let last = '';
  for (let i = 0; i < 120; i++) {
    const st = await p.evaluate(() => {
      const txt = document.body ? document.body.innerText : '';
      const m = txt.match(/[^\n]*(واقف|أطول من المعتاد|إعادة المحاولة)[^\n]*/g);
      return { hits: m ? m.map((s) => s.trim().slice(0, 80)) : [] };
    }).catch(() => ({ hits: [] }));
    const joined = st.hits.join(' | ');
    if (joined && joined !== last) { marks.push({ ms: Date.now() - t0, text: joined }); last = joined; }
    if (marks.some((x) => /واقف/.test(x.text)) && Date.now() - t0 > marks.find((x) => /واقف/.test(x.text)).ms + 1500) break;
    await sleep(400);
  }
  console.log(JSON.stringify({ marks, errs }));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
