'use strict';
/* qa4/zoomleak2.js — إعادة فحص التسريب مع تأكيد إن اللعبة فعلاً دخلت المدينة (اللوبي اتقفل + العربية بتتحرك) */
const puppeteer = require('puppeteer-core');
const GAME = process.argv[2] || 'https://zayroclips.github.io/cairo-taxi/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const client = await p.target().createCDPSession();
  const out = { ua: await p.evaluate(() => navigator.userAgent).catch(() => null), steps: [] };
  const read = () => p.evaluate(() => {
    const vv = window.visualViewport;
    const m = document.querySelector('meta[name=viewport]');
    const lob = document.querySelector('#lobby');
    const lr = lob ? lob.getBoundingClientRect() : null;
    return { scale: vv ? Math.round(vv.scale * 1000) / 1000 : null, vvW: vv ? Math.round(vv.width) : null, vvH: vv ? Math.round(vv.height) : null, meta: m ? m.content : null, bodyTouch: getComputedStyle(document.body).touchAction, lobbyOpen: !!(lr && lr.width > 0), build: (window.__ct4 && window.__ct4.build) || null };
  }).catch((e) => ({ err: String(e).slice(0, 60) }));
  const pinch = async (cx, cy, from, to, steps = 8) => {
    const tp = (d) => [{ x: cx - d / 2, y: cy, id: 1, radiusX: 8, radiusY: 8, force: 1 }, { x: cx + d / 2, y: cy, id: 2, radiusX: 8, radiusY: 8, force: 1 }];
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(from) });
    for (let i = 1; i <= steps; i++) { const d = from + (to - from) * i / steps; await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(d) }); await sleep(35); }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(450);
  };
  const tap = async (x, y) => { const t = [{ x, y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: t }); await sleep(1200); };
  await p.goto(GAME, { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 220; i++) { await sleep(300); const ok = await p.evaluate(() => { const l = document.querySelector('#lobby'); return !!(l && l.getBoundingClientRect().width > 0); }).catch(() => false); if (ok) break; }
  await sleep(800);
  out.steps.push({ step: 'lobby', s: await read() });
  await pinch(195, 430, 40, 320);
  out.steps.push({ step: 'after_pinch', s: await read() });
  const btn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); const vv = window.visualViewport; return { lx: Math.round(r.x + r.width / 2), ly: Math.round(r.y + r.height / 2), sx: Math.round(r.x + r.width / 2 - vv.offsetLeft), sy: Math.round(r.y + r.height / 2 - vv.offsetTop), visW: Math.round(vv.width), visH: Math.round(vv.height) }; }).catch(() => null);
  out.btn = btn;
  // محاولة ١: الضغط على إحداثيات التخطيط
  await tap(btn.lx, btn.ly);
  out.steps.push({ step: 'after_tap_layoutcoords', s: await read() });
  // محاولة ٢: لو اللوبي لسه مفتوح، اضغط على إحداثيات الشاشة المرئية
  let s2 = await read();
  if (s2.lobbyOpen && btn) { await tap(btn.sx, btn.sy); out.steps.push({ step: 'after_tap_viewcoords', s: await read() }); }
  // هل العربية بتتحرك؟
  await p.keyboard.down('KeyW'); await sleep(1500); await p.keyboard.up('KeyW');
  out.speedAfterW = await p.evaluate(() => { try { return Math.round(window.__qa.state().speed * 10) / 10; } catch (e) { return null; } }).catch(() => null);
  out.steps.push({ step: 'driving', s: await read() });
  await pinch(195, 420, 40, 320);
  out.steps.push({ step: 'driving_after_pinch', s: await read() });
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
