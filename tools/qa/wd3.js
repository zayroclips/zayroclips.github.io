'use strict';
/* qa4/wd3.js — مسار التعافي التلقائي: منع الباندل 20 ث → فك الحجب → مراقبة 40 ث (reload تلقائي؟ ct4rec/ct4v؟ ?r=؟)
 * ثم تكرار السيناريو في نفس الجلسة للتأكد إن الحارس بيمنع اللوب.
 * node qa4/wd3.js <url> [blockSec] [watchSec]
 */
const puppeteer = require('puppeteer-core');
const URL0 = process.argv[2] || 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/?k=k4dc15ee044f1e43091abf0d9d0102a2e&qa=1';
const BLOCK = Number(process.argv[3] || 20);
const WATCH = Number(process.argv[4] || 40);
const WATCH2 = Number(process.argv[5] || WATCH);
const GAP = Number(process.argv[6] || 0); // ثواني انتظار بين المرحلتين (عشان نافذة الحارس تخلص)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.evaluateOnNewDocument(() => { window.__loadId = Math.random().toString(36).slice(2, 8); });
  const cdp = await p.target().createCDPSession();
  try { await cdp.send('Network.enable'); if (process.env.SW_BYPASS === '1') await cdp.send('Network.setBypassServiceWorker', { bypass: true }); } catch (e) { }
  let blocked = true, blockedCount = 0;
  const probeHits = { bundle: [], versionJson: [] };
  await p.setRequestInterception(true);
  p.on('request', (r) => { const u = r.url(); const m = r.method(); const t = Date.now(); if (/bundle\.[^/]+\.js/.test(u)) { probeHits.bundle.push({ t, m, u: u.split('/').pop() }); if (blocked) { blockedCount++; return r.abort().catch(() => { }); } } else if (/version\.json/.test(u)) { probeHits.versionJson.push({ t, m }); } r.continue().catch(() => { }); });
  const navs = [];
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) navs.push({ t: Date.now(), url: f.url() }); });
  const out = { url: URL0, blockSec: BLOCK, watchSec: WATCH, phase1: null, phase2: null, errs };
  const state = () => p.evaluate(() => {
    const txt = document.body ? document.body.innerText : '';
    const hits = txt.match(/[^\n]*(واقف|أطول من المعتاد|إعادة المحاولة|نسخة جديدة|جاري التحميل)[^\n]*/g) || [];
    let ss = {};
    try { ss = { ct4rec: sessionStorage.getItem('ct4rec'), ct4v: sessionStorage.getItem('ct4v'), ct4rl: sessionStorage.getItem('ct4rl') }; } catch (e) { }
    return { hits: hits.map((s) => s.trim().slice(0, 60)), ready: !!(window.__ct4 && window.__qa), build: (window.__ct4 && window.__ct4.build) || null, href: location.href, loadId: window.__loadId || null, ss };
  }).catch(() => ({}));
  const t0 = Date.now();
  await p.goto(URL0, { waitUntil: 'domcontentloaded' });
  const marks = []; let last = '';
  let reloadAt = null;
  while (Date.now() - t0 < (BLOCK + WATCH) * 1000) {
    if (blocked && Date.now() - t0 > BLOCK * 1000) { blocked = false; }
    const st = await state();
    const j = (st.hits || []).join(' | ');
    if (j !== last) { marks.push({ ms: Date.now() - t0, text: j, ready: st.ready, href: st.href }); last = j; }
    { const recent = navs.filter((n) => Date.now() - n.t < 10000).length; if (recent > 3) { out.storm = { phase: 1, navsIn10s: recent }; marks.push({ ms: Date.now() - t0, text: 'STORM navsIn10s=' + recent }); break; } }
    if (st.ready) { if (!reloadAt) reloadAt = Date.now() - t0; marks.push({ ms: reloadAt, text: 'READY build=' + st.build + ' href=' + st.href + ' ct4v=' + (st.ss || {}).ct4v + ' ct4rl=' + (st.ss || {}).ct4rl }); break; }
    await sleep(400);
  }
  const fin = await state();
  out.probeHits = { bundle: probeHits.bundle.length, versionJson: probeHits.versionJson.length, bundleSample: probeHits.bundle.slice(0, 6).map((x) => x.m + ' ' + x.u) };
  out.phase1 = { marks, blockedCount, navs: navs.map((n) => ({ ms: n.t - t0, url: n.url })), reloadAt, final: fin, recovered: !!fin.ready };
  if (GAP > 0) { await sleep(GAP * 1000); }
  // المرحلة ٢: نفس السيناريو في نفس الجلسة
  blocked = true; blockedCount = 0; navs.length = 0;
  const t1 = Date.now();
  await p.reload({ waitUntil: 'domcontentloaded' }).catch(() => { });
  const marks2 = []; last = ''; let reloadAt2 = null; let navCount = 0;
  const navBefore = navs.length;
  while (Date.now() - t1 < (BLOCK + WATCH2) * 1000) {
    if (blocked && Date.now() - t1 > BLOCK * 1000) { blocked = false; }
    const st = await state();
    const j = (st.hits || []).join(' | ');
    if (j !== last) { marks2.push({ ms: Date.now() - t1, text: j, ready: st.ready, href: st.href }); last = j; }
    { const recent = navs.filter((n) => Date.now() - n.t < 10000).length; if (recent > 3) { out.storm = { phase: 2, navsIn10s: recent }; marks2.push({ ms: Date.now() - t1, text: 'STORM navsIn10s=' + recent }); break; } }
    if (st.ready) { if (!reloadAt2) reloadAt2 = Date.now() - t1; marks2.push({ ms: reloadAt2, text: 'READY2 build=' + st.build + ' href=' + st.href + ' ct4v=' + (st.ss || {}).ct4v + ' ct4rl=' + (st.ss || {}).ct4rl }); break; }
    await sleep(400);
  }
  const fin2 = await state();
  const navs2 = navs.map((n) => ({ ms: n.t - t1, url: n.url }));
  out.phase2 = { marks: marks2, blockedCount, navs: navs2, navCount: navs2.length, reloadAt: reloadAt2, final: fin2, recovered: !!fin2.ready, loopSuspected: navs2.length > 3 };
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
