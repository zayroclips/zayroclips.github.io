'use strict';
/* qa4/wd2.js — هل مسار «بنجهّز نسخة جديدة…» بيتعافى لوحده؟ نمنع الباندل 20 ث وبعدها نسمح. */
const puppeteer = require('puppeteer-core');
const GAME = process.argv[2] || 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const BLOCK = Number(process.argv[3] || 20);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  let blocked = true;
  const blockedUrls = [];
  await p.setRequestInterception(true);
  p.on('request', (r) => { const u = r.url(); if (blocked && /bundle\.[^/]+\.js/.test(u)) { blockedUrls.push(u.split('/').pop()); return r.abort().catch(() => { }); } r.continue().catch(() => { }); });
  const t0 = Date.now();
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  const marks = []; let last = '';
  let unblockedAt = null;
  while (Date.now() - t0 < (BLOCK + 40) * 1000) {
    if (blocked && Date.now() - t0 > BLOCK * 1000) { blocked = false; unblockedAt = Date.now() - t0; }
    const st = await p.evaluate(() => { const txt = document.body ? document.body.innerText : ''; const m = txt.match(/[^\n]*(واقف|أطول من المعتاد|إعادة المحاولة|نسخة جديدة|جاري التحميل)[^\n]*/g); return { hits: m ? m.map((s) => s.trim().slice(0, 70)) : [], ready: !!(window.__ct4 && window.__qa), lobby: (() => { try { return !!(window.__ct4 && window.__ct4.lobby && window.__ct4.lobby().open); } catch (e) { return false; } })(), build: (window.__ct4 && window.__ct4.build) || null }; }).catch(() => ({ hits: [] }));
    const j = (st.hits || []).join(' | ');
    if (j && j !== last) { marks.push({ ms: Date.now() - t0, text: j, ready: st.ready }); last = j; }
    if (st.ready && st.lobby) { marks.push({ ms: Date.now() - t0, text: 'LOBBY_READY build=' + st.build }); break; }
    await sleep(400);
  }
  console.log(JSON.stringify({ blockMs: BLOCK, unblockedAt, blockedRequests: blockedUrls, marks, errs, finalReady: await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => null) }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
