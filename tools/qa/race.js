'use strict';
/* qa4/race.js — raceStart(laps) ثم raceFinish(seconds): المكافأة = 90 + max(0,180−t)×2
 * node qa4/race.js <expectedBuild> 20 45 999
 */
const puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const SECS = process.argv.slice(3).map(Number).filter((n) => !isNaN(n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 140; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(3000);
  let build = null;
  for (let i = 0; i < 20; i++) { build = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null); if (build) break; await sleep(500); }
  const out = { build, results: [], errs };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  const hasStart = await p.evaluate(() => typeof (window.__qa && window.__qa.raceStart) === 'function').catch(() => false);
  out.hasRaceStart = hasStart;
  if (!hasStart) { console.log(JSON.stringify(out)); await b.close(); process.exit(2); }
  // اقفل اللوبي الأول (raceStart بيرفض لو فيه منيو مفتوح)
  const btn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), open: !!(window.__ct4.lobby && window.__ct4.lobby().open) }; }).catch(() => null);
  if (btn && btn.open) {
    const client = await p.target().createCDPSession();
    const tp = [{ x: btn.x, y: btn.y, radiusX: 6, radiusY: 6, force: 1 }];
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp });
    await sleep(60);
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp });
    await sleep(1200);
  }
  out.lobbyClosed = await p.evaluate(() => !(window.__ct4.lobby && window.__ct4.lobby().open)).catch(() => null);
  // زرع محفظة QA معلومة
  await p.evaluate(() => { try { localStorage.setItem('ct4.qa.cairo-taxi4.wallet.v1', '0'); } catch (e) { } });
  for (const s of SECS) {
    const start = await p.evaluate((laps) => { try { return window.__qa.raceStart(laps); } catch (e) { return 'ERR ' + String(e); } }, 1);
    let st = null;
    for (let i = 0; i < 40; i++) { await sleep(500); st = await p.evaluate(() => { try { return window.__qa.raceState(); } catch (e) { return null; } }).catch(() => null); if (st && st.active && typeof st.elapsed === 'number' && st.elapsed > 0.5) break; }
    const before = await p.evaluate(() => { try { return Number(localStorage.getItem('ct4.qa.cairo-taxi4.wallet.v1') || 0); } catch (e) { return null; } });
    let fin = null;
    for (let k = 0; k < 6; k++) { fin = await p.evaluate((sec) => { try { return window.__qa.raceFinish(sec); } catch (e) { return 'ERR ' + String(e); } }, s); if (!(fin && fin.error && /countdown/i.test(String(fin.error)))) break; await sleep(1500); }
    const after = await p.evaluate(() => { try { return Number(localStorage.getItem('ct4.qa.cairo-taxi4.wallet.v1') || 0); } catch (e) { return null; } });
    const expect = 90 + Math.max(0, 180 - s) * 2;
    out.results.push({ seconds: s, start, raceStateAfterStart: st, before, finish: fin, after, expect, paid: (typeof fin === 'object' && fin && typeof fin.reward === 'number') ? fin.reward : null, ok: (typeof fin === 'object' && fin && fin.reward === expect) });
    await sleep(800);
  }
  out.pass = out.results.every((r) => r.ok);
  console.log(JSON.stringify(out));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
