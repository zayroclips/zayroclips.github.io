'use strict';
/* qa4/revstep.js — توجيه الرجوع بخطوات محاكاة ثابتة (16ms) عبر __qa.step: زاوية/خطوة وزاوية/ثانية محاكاة. */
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
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 160; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(1200);
  let build = null;
  for (let i = 0; i < 15; i++) { build = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null); if (build) break; await sleep(300); }
  const out = { build, errs, revSpeed: null, steps: [], sumAbsDeg: 0, netDeg: 0, degPerSimSec: null, perStep: [] };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  out.hasStep = await p.evaluate(() => typeof (window.__qa && window.__qa.step) === 'function').catch(() => false);
  const run = (n, keys) => p.evaluate((cnt, ks) => {
    const s0 = window.__qa.state();
    const res = [];
    for (let i = 0; i < cnt; i++) { try { window.__qa.step(16); } catch (e) { return { err: String(e) }; } const s = window.__qa.state(); res.push({ h: s.heading, sp: s.speed, dmg: s.dmg }); }
    return { start: { h: s0.heading, sp: s0.speed }, samples: res };
  }, n, keys).catch((e) => ({ err: String(e).slice(0, 80) }));
  // رجوع لحد 95
  await p.keyboard.down('KeyS');
  const acc = await run(400, ['KeyS']);
  if (acc && acc.samples) { out.revSpeed = Math.round(Math.abs(acc.samples[acc.samples.length - 1].sp) * 10) / 10; out.accelTail = acc.samples.slice(-3); }
  else out.accErr = acc;
  // شمال كامل 2.5 ث محاكاة = 156 خطوة × 16ms
  await p.keyboard.down('KeyA');
  const turn = await run(156, ['KeyS', 'KeyA']);
  await p.keyboard.up('KeyA'); await p.keyboard.up('KeyS');
  if (turn && turn.samples) {
    let prev = turn.start.h;
    for (let i = 0; i < turn.samples.length; i++) {
      let dh = turn.samples[i].h - prev; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
      const dd = dh * 180 / Math.PI;
      out.sumAbsDeg += Math.abs(dd); out.netDeg += dd;
      if (i % 10 === 0 || Math.abs(dd) > 0.01) out.perStep.push({ i, dhDeg: Math.round(dd * 100) / 100, sp: Math.round(turn.samples[i].sp * 10) / 10, dmg: turn.samples[i].dmg });
      prev = turn.samples[i].h;
    }
    out.simSeconds = 156 * 0.016;
    out.sumAbsDeg = Math.round(out.sumAbsDeg * 10) / 10; out.netDeg = Math.round(out.netDeg * 10) / 10;
    out.degPerSimSec = Math.round(out.netDeg / out.simSeconds * 10) / 10;
    out.endSpeed = Math.round(turn.samples[turn.samples.length - 1].sp * 10) / 10;
    out.endDmg = turn.samples[turn.samples.length - 1].dmg;
    out.maxPerStepDeg = Math.max(...out.perStep.map((x) => Math.abs(x.dhDeg)));
  } else out.turnErr = turn;
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
