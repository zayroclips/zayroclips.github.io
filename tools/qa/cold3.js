'use strict';
/* qa4/cold3.js — ٣ تحميلات باردة على context جديد كل مرة: وقت __ct4-ready، وقت ظهور اللوبي، وتحذير «التحميل بياخد وقت أطول».
 * node qa4/cold3.js <expectedBuild> [n]
 */
const puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const N = Number(process.argv[3] || 3);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function one(i) {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = [], failed = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  p.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url().slice(-40)); });
  const t0 = Date.now();
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  const o = { run: i, tReady: null, tLobby: null, build: null, warnAt: null, warnText: null, errs, failed };
  for (let k = 0; k < 400; k++) {
    const st = await p.evaluate(() => {
      const r = { ready: !!(window.__ct4 && window.__qa), build: (window.__ct4 && window.__ct4.build) || null, lobby: false, warn: null };
      try { r.lobby = !!(window.__ct4 && window.__ct4.lobby && window.__ct4.lobby().open); } catch (e) { }
      const txt = document.body ? document.body.innerText : '';
      const m = txt.match(/[^\n]*أطول من المعتاد[^\n]*/);
      if (m) r.warn = m[0].trim().slice(0, 90);
      return r;
    }).catch(() => ({}));
    const t = Date.now() - t0;
    if (!o.tReady && st.ready) { o.tReady = t; o.build = st.build; }
    if (!o.tLobby && st.lobby) o.tLobby = t;
    if (!o.warnAt && st.warn) { o.warnAt = t; o.warnText = st.warn; }
    if (o.tReady && o.tLobby && t > o.tLobby + 1500) break;
    await sleep(150);
  }
  o.total = Date.now() - t0;
  await b.close();
  return o;
}
(async () => {
  const out = { expect: EXPECT, runs: [] };
  for (let i = 1; i <= N; i++) { const r = await one(i); out.runs.push(r); console.log('RUN ' + JSON.stringify(r)); }
  console.log(JSON.stringify(out));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
