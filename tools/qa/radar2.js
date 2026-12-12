'use strict';
/* qa4/radar2.js — قاعدة الرادار الجديدة: الغرامة في الحارة الجنب العربية بس، ومش على الاتجاه المعاكس.
 * node qa4/radar2.js <expectedBuild>
 */
const puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CASES = [
  { name: 'IDX2_same_lane', a: { kmh: 100, lateral: 0, dot: 1, idx: 2 } },
  { name: 'IDX1_same_lane', a: { kmh: 100, lateral: 0, dot: 1, idx: 1 } },
  { name: 'A_same_lane_over_0', a: { kmh: 100, lateral: 0, dot: 1 } },
  { name: 'B_3_9m_over', a: { kmh: 100, lateral: 3.9, dot: 1 } },
  { name: 'C_4_0m_over', a: { kmh: 100, lateral: 4.0, dot: 1 } },
  { name: 'D_4_1m_over', a: { kmh: 100, lateral: 4.1, dot: 1 } },
  { name: 'E_8_0m_over', a: { kmh: 100, lateral: 8.0, dot: 1 } },
  { name: 'F_neg_3_9m_over', a: { kmh: 100, lateral: -3.9, dot: 1 } },
  { name: 'G_neg_4_1m_over', a: { kmh: 100, lateral: -4.1, dot: 1 } },
  { name: 'H_opposite_100', a: { kmh: 100, lateral: 0, dot: -1 } },
  { name: 'I_opposite_140', a: { kmh: 140, lateral: 0, dot: -1 } },
  { name: 'J_opposite_4_0m_140', a: { kmh: 140, lateral: 4.0, dot: -1 } },
  { name: 'K_under_40', a: { kmh: 40, lateral: 0, dot: 1 } },
  { name: 'L_under_55', a: { kmh: 55, lateral: 0, dot: 1 } }
];
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 120; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => 0)) break; }
  await sleep(3000);
  let build = null;
  for (let i = 0; i < 20; i++) { build = await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null); if (build) break; await sleep(500); }
  const out = { build, cases: [], audio: null, errs };
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, expect: EXPECT })); await b.close(); process.exit(1); }
  for (const c of CASES) {
    const r = await p.evaluate((a) => { try { return window.__qa.radarProbe(a); } catch (e) { return { err: String(e) }; } }, c.a).catch((e) => ({ err: String(e).slice(0, 80) }));
    out.cases.push({ name: c.name, arg: c.a, ret: r });
  }
  out.audio = await p.evaluate(() => { try { return window.__qa.audioProbe(); } catch (e) { return { err: String(e) }; } }).catch((e) => ({ err: String(e).slice(0, 80) }));
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
