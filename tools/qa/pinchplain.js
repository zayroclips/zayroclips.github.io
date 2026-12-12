'use strict';
/* qa4/pinchplain.js — اللينك العادي (من غير qa=1): اللوبي والقوائم عند scale 2.00 وهل الأزرار قابلة للوصول والضغط. */
const puppeteer = require('puppeteer-core');
const GAME = process.argv[2] || 'https://zayroclips.github.io/cairo-taxi/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  const client = await p.target().createCDPSession();
  await p.goto(GAME, { waitUntil: 'domcontentloaded' });
  // استنى اللوبي
  for (let i = 0; i < 200; i++) { await sleep(300); const ok = await p.evaluate(() => { const l = document.querySelector('#lobby'); if (!l) return false; const cs = getComputedStyle(l); return cs.display !== 'none' && cs.visibility !== 'hidden' && l.getBoundingClientRect().width > 0; }).catch(() => false); if (ok) break; }
  await sleep(800);
  const read = () => p.evaluate(() => {
    const vv = window.visualViewport;
    const lob = document.querySelector('#lobby');
    const btn = document.querySelector('#lobby [data-mode="play"]') || document.querySelector('#lobby button');
    const r = btn ? btn.getBoundingClientRect() : null;
    const cs = btn ? getComputedStyle(btn) : null;
    const visTop = vv ? vv.offsetTop : 0, visLeft = vv ? vv.offsetLeft : 0;
    const visW = vv ? vv.width : innerWidth, visH = vv ? vv.height : innerHeight;
    const inView = r ? (r.top >= visTop && r.bottom <= visTop + visH && r.left >= visLeft && r.right <= visLeft + visW) : null;
    const cx = r ? r.x + r.width / 2 : null, cy = r ? r.y + r.height / 2 : null;
    const hit = (cx !== null) ? (() => { const e = document.elementFromPoint(cx - visLeft, cy - visTop); return e ? (e.id || e.tagName) + (btn && (e === btn || btn.contains(e)) ? ':BTN' : '') : null; })() : null;
    return { scale: vv ? Math.round(vv.scale * 1000) / 1000 : null, visW: Math.round(visW), visH: Math.round(visH), offsetTop: Math.round(visTop), offsetLeft: Math.round(visLeft), lobbyVisible: !!(lob && getComputedStyle(lob).display !== 'none' && lob.getBoundingClientRect().width > 0), lobbyRect: lob ? { w: Math.round(lob.getBoundingClientRect().width), h: Math.round(lob.getBoundingClientRect().height) } : null, btnRect: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null, btnFontPx: cs ? cs.fontSize : null, btnInVisualViewport: inView, hitAtBtnCenter: hit, scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight };
  }).catch((e) => ({ err: String(e).slice(0, 80) }));
  const out = { build: await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null), steps: [], errs };
  out.steps.push({ step: 'lobby_scale1', s: await read() });
  await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
  await sleep(700);
  out.steps.push({ step: 'lobby_scale2', s: await read() });
  // مرّر لحد ما الزرار يبان
  const scrolled = await p.evaluate(() => { const vv = window.visualViewport; const btn = document.querySelector('#lobby [data-mode="play"]') || document.querySelector('#lobby button'); if (!btn || !vv) return null; const r = btn.getBoundingClientRect(); window.scrollTo(0, Math.max(0, r.top - vv.height / 2 + r.height / 2)); return { scrollY: Math.round(window.scrollY) }; }).catch(() => null);
  await sleep(500);
  out.scrolled = scrolled;
  out.steps.push({ step: 'after_scroll', s: await read() });
  // اضغط على مركز الزرار في إحداثيات الـlayout viewport
  const tapInfo = await p.evaluate(() => { const vv = window.visualViewport; const btn = document.querySelector('#lobby [data-mode="play"]') || document.querySelector('#lobby button'); if (!btn) return null; const r = btn.getBoundingClientRect(); const x = Math.round(r.x + r.width / 2), y = Math.round(r.y + r.height / 2); const e = document.elementFromPoint(x - (vv ? vv.offsetLeft : 0), y - (vv ? vv.offsetTop : 0)); return { x, y, hit: e ? (e.id || e.tagName) + (e === btn || btn.contains(e) ? ':BTN' : '') : null }; }).catch(() => null);
  out.tap = tapInfo;
  if (tapInfo) {
    const tp = [{ x: tapInfo.x, y: tapInfo.y, radiusX: 6, radiusY: 6, force: 1 }];
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp });
    await sleep(70);
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp });
    await sleep(1200);
  }
  out.lobbyAfterTap = await p.evaluate(() => { const l = document.querySelector('#lobby'); return l ? getComputedStyle(l).display : 'missing'; }).catch(() => null);
  out.steps.push({ step: 'after_tap', s: await read() });
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
