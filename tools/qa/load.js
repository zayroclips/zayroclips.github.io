'use strict';
/* qa4/load.js — زمن التحميل البارد + هل شاشة التحميل بتعلّق من غير مسار إعادة محاولة.
 * node qa4/load.js [expectedBuild]
 */
const https = require('https'), puppeteer = require('puppeteer-core');
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const launch = () => puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });

async function coldLoad() {
  const b = await launch();
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const client = await p.target().createCDPSession();
  await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.setCacheEnabled(false);
  const t0 = Date.now();
  const nav = await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' });
  const tDom = Date.now() - t0;
  let tCtx = null, tHud = null, tScene = null;
  for (let i = 0; i < 200; i++) {
    await sleep(100);
    const s = await p.evaluate(() => ({
      ctx: !!(window.__ct4 && window.__ct4.engine),
      hud: !!document.querySelector('#boot') && getComputedStyle(document.getElementById('boot')).display === 'none',
      scene: !!(window.__ct4 && window.__ct4.scene && window.__ct4.scene.getActiveMeshes && window.__ct4.scene.getActiveMeshes().length > 0),
      boot: (() => { const el = document.getElementById('bmsg'); return el ? el.textContent.trim().slice(0, 40) : null; })()
    })).catch(() => ({}));
    if (s.ctx && tCtx == null) tCtx = Date.now() - t0;
    if (s.hud && tHud == null) tHud = Date.now() - t0;
    if (s.scene && tScene == null) { tScene = Date.now() - t0; break; }
  }
  const out = { status: nav && nav.status(), tDom, tCtx, tHud, tScene, build: await p.evaluate(() => window.__ct4 && window.__ct4.build).catch(() => null) };
  await b.close();
  return out;
}

async function blockedBundle() {
  const b = await launch();
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await p.setRequestInterception(true);
  p.on('request', (r) => { if (/bundle\.b\d+.*\.js/.test(r.url())) r.abort(); else r.continue(); });
  await p.goto(GAME + '?k=' + KEY + '&qa=1', { waitUntil: 'domcontentloaded' }).catch(() => { });
  await sleep(12000);
  const st = await p.evaluate(() => {
    const boot = document.getElementById('boot');
    const msg = document.getElementById('bmsg');
    const btn = document.querySelector('#boot button, #boot a, #err button, [data-retry], .retry');
    return {
      bootVisible: boot ? getComputedStyle(boot).display !== 'none' : null,
      msg: msg ? msg.textContent.trim().slice(0, 80) : null,
      retryElement: btn ? (btn.textContent || '').trim().slice(0, 30) : null,
      errShown: (() => { const e = document.getElementById('err'); return e ? (getComputedStyle(e).display !== 'none' ? (e.textContent || '').trim().slice(0, 80) : false) : null; })(),
      hasCtx: !!(window.__ct4 && window.__ct4.engine)
    };
  }).catch((e) => ({ evalErr: String(e) }));
  await b.close();
  return st;
}

(async () => {
  const out = {};
  out.cold = await coldLoad();
  if (EXPECT && out.cold.build && out.cold.build !== EXPECT) out.tagMismatch = { expect: EXPECT, got: out.cold.build };
  out.blockedBundle = await blockedBundle();
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
