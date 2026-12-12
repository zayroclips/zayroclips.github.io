'use strict';
/* qa4/traffic2.js — b134+: trafficProbe (nodeDot/detailDot + badNode/badDetail) و trafficModelProbe (plusZDot).
 * node qa4/traffic2.js <expectedBuild> [seconds]
 * بياخد عينات مستمرة، وبيحفظ أول عينة خام في اللوج عشان لو الشكل مختلف أعدّل.
 */
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const SECS = Number(process.argv[3] || 30);
const OUT = process.argv[4] || '/tmp/traffic2.json';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r3 = (x) => (typeof x === 'number' ? Math.round(x * 1000) / 1000 : x);
function num(o) { return typeof o === 'number' && isFinite(o); }
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = [], failed = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  p.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url().slice(-40)); });
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 140; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(3000);
  let build = null;
  for (let i = 0; i < 20; i++) { build = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null); if (build) break; await sleep(500); }
  const out = { build, seconds: SECS, samples: 0, badNodeMax: 0, badDetailMax: 0, nodeDotMin: null, detailDotMin: null, carIds: {}, nodeNegSamples: 0, detailNegSamples: 0, raw0: null, model: null, pass: null, errs, failed };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  const has = await p.evaluate(() => ({ tp: typeof (window.__qa && window.__qa.trafficProbe) === 'function', mp: typeof (window.__qa && window.__qa.trafficModelProbe) === 'function' })).catch(() => ({}));
  out.has = has;
  if (!has.tp) { console.log(JSON.stringify(out)); await b.close(); process.exit(2); }
  const t0 = Date.now();
  while (Date.now() - t0 < SECS * 1000) {
    const raw = await p.evaluate(() => { try { return window.__qa.trafficProbe(); } catch (e) { return { err: String(e) }; } }).catch((e) => ({ err: String(e).slice(0, 80) }));
    out.samples++;
    if (out.raw0 === null) out.raw0 = Array.isArray(raw) ? raw.slice(0, 3) : raw;
    const cars = Array.isArray(raw) ? raw : (raw && (raw.cars || raw.list || raw.items)) || null;
    if (num(raw && raw.badNode)) out.badNodeMax = Math.max(out.badNodeMax, raw.badNode);
    if (num(raw && raw.badDetail)) out.badDetailMax = Math.max(out.badDetailMax, raw.badDetail);
    if (cars) {
      let negN = 0, negD = 0;
      let ci = -1;
      for (const c of cars) {
        ci++;
        const id = String(c && (c.id !== undefined ? c.id : (c.model || c.name || 'car') + '#' + ci));
        const nd = c && (num(c.nodeDot) ? c.nodeDot : (num(c.dot) ? c.dot : null));
        const dd = c && (num(c.detailDot) ? c.detailDot : (num(c.detail) ? c.detail : null));
        if (!out.carIds[id]) out.carIds[id] = { n: 0, nodeDotMin: null, detailDotMin: null };
        const rec = out.carIds[id]; rec.n++;
        if (nd !== null) { rec.nodeDotMin = rec.nodeDotMin === null ? nd : Math.min(rec.nodeDotMin, nd); out.nodeDotMin = out.nodeDotMin === null ? nd : Math.min(out.nodeDotMin, nd); if (nd < 0) negN++; }
        if (dd !== null) { out.detailSeen = (out.detailSeen || 0) + 1; rec.detailDotMin = rec.detailDotMin === null ? dd : Math.min(rec.detailDotMin, dd); out.detailDotMin = out.detailDotMin === null ? dd : Math.min(out.detailDotMin, dd); if (dd < 0) negD++; }
      }
      if (negN) out.nodeNegSamples++;
      if (negD) out.detailNegSamples++;
    }
    await sleep(300);
  }
  const mp = await p.evaluate(() => { try { return window.__qa.trafficModelProbe(); } catch (e) { return { err: String(e) }; } }).catch((e) => ({ err: String(e).slice(0, 80) }));
  out.model = mp;
  const models = Array.isArray(mp) ? mp : (mp && (mp.models || mp.list)) || null;
  out.modelCount = models ? models.length : null;
  out.modelBad = models ? models.filter((m) => !(num(m.plusZDot) && m.plusZDot > 0.95)).map((m) => ({ id: m.id || m.name, plusZDot: r3(m.plusZDot) })) : null;
  out.carCount = Object.keys(out.carIds).length;
  out.nodeDotMin = r3(out.nodeDotMin); out.detailDotMin = r3(out.detailDotMin);
  out.pass = out.samples > 0 && out.badNodeMax === 0 && out.badDetailMax === 0 && (out.nodeDotMin === null || out.nodeDotMin > 0) && (out.detailDotMin === null || out.detailDotMin > 0) && (!out.modelBad || out.modelBad.length === 0);
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ build: out.build, samples: out.samples, carCount: out.carCount, detailSeen: out.detailSeen || 0, badNodeMax: out.badNodeMax, badDetailMax: out.badDetailMax, nodeDotMin: out.nodeDotMin, detailDotMin: out.detailDotMin, nodeNegSamples: out.nodeNegSamples, detailNegSamples: out.detailNegSamples, modelCount: out.modelCount, modelBad: out.modelBad, pass: out.pass, has: out.has, errs: out.errs, failed: out.failed }));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
