'use strict';
/* qa4/b143.js — committeeList + radarProbe(idx) على كل اللجان + speedProbe + mapProbe. */
const puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  const client = await p.target().createCDPSession();
  await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 160; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(1500);
  let build = null;
  for (let i = 0; i < 15; i++) { build = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null); if (build) break; await sleep(300); }
  const out = { build, errs, list: null, radar: [], speed: null, map: null };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  const ev = (fn, arg) => p.evaluate((f, a) => { try { return typeof window.__qa[f] === 'function' ? (a === undefined ? window.__qa[f]() : window.__qa[f](a)) : 'MISSING'; } catch (e) { return { err: String(e) }; } }, fn, arg).catch((e) => ({ err: String(e).slice(0, 80) }));
  out.list = await ev('committeeList');
  const n = Array.isArray(out.list) ? out.list.length : 0;
  for (let i = 0; i < Math.max(n, 1); i++) {
    for (const lat of [0, 3.9, 4.0, 4.1, 8.0]) {
      const r = await ev('radarProbe', { kmh: 100, lateral: lat, dot: 1, committee: i });
      out.radar.push({ idx: i, lat, axis: r && r.axis, center: r && r.laneCenter, half: r && r.laneHalfM, from: r && r.laneFromM, to: r && r.laneToM, sameLane: r && r.sameLane, viol: r && r.violation, fine: r && r.fine });
    }
    const opp = await ev('radarProbe', { kmh: 140, lateral: 0, dot: -1, committee: i });
    out.radar.push({ idx: i, lat: 0, opposite: true, axis: opp && opp.axis, viol: opp && opp.violation, fine: opp && opp.fine });
  }
  out.speed = await ev('speedProbe');
  out.map = await ev('mapProbe');
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
