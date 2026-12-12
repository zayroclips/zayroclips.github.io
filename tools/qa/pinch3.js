'use strict';
/* qa4/pinch3.js — b156: سقف الزوم في اللوبي 3.00، القوائم (جراج/عن اللعبة/التحديات) بتفتح وزرارها الأساسي قابل للوصول، والسواقة بترفض الـpinch. اللينك العام. */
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
  for (let i = 0; i < 220; i++) { await sleep(300); const ok = await p.evaluate(() => { const l = document.querySelector('#lobby'); return !!(l && l.getBoundingClientRect().width > 0); }).catch(() => false); if (ok) break; }
  await sleep(1000);
  const out = { url: GAME, build: await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null), steps: [], menus: [], errs };
  const scale = () => p.evaluate(() => (window.visualViewport ? Math.round(window.visualViewport.scale * 1000) / 1000 : null)).catch(() => null);
  const tapXY = async (x, y) => { const tp = [{ x, y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp }); await sleep(800); };
  const pinch = async (cx, cy, from, to, steps = 6) => {
    const t1 = [{ x: cx - from / 2, y: cy, id: 1, radiusX: 6, radiusY: 6, force: 1 }, { x: cx + from / 2, y: cy, id: 2, radiusX: 6, radiusY: 6, force: 1 }];
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t1 });
    for (let i = 1; i <= steps; i++) { const d = from + (to - from) * i / steps; await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx - d / 2, y: cy, id: 1, radiusX: 6, radiusY: 6, force: 1 }, { x: cx + d / 2, y: cy, id: 2, radiusX: 6, radiusY: 6, force: 1 }] }); await sleep(30); }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(400);
  };
  out.steps.push({ step: 'lobby_scale', scale: await scale() });
  await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 3 });
  await sleep(600);
  out.steps.push({ step: 'lobby_scale3_cdp', scale: await scale() });
  await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
  await sleep(400);
  // القوائم: ابحث عن أزرار اللوبي وافتح كل واحد
  const menuBtns = await p.evaluate(() => [...document.querySelectorAll('#lobby button, #lobby [role="button"]')].map((e) => { const r = e.getBoundingClientRect(); return { label: (e.textContent || '').trim().slice(0, 24), id: e.id || null, x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((x) => x.w > 0));
  out.menuButtons = menuBtns;
  for (const mb of menuBtns) {
    await tapXY(mb.x, mb.y);
    const st = await p.evaluate(() => {
      const vv = window.visualViewport;
      const vis = [...document.querySelectorAll('div,section')].filter((e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 200 && r.height > 200 && parseFloat(cs.opacity || '1') > 0.5 && cs.position !== 'static'; }).map((e) => ({ id: e.id || null, cls: String(e.className).slice(0, 24), w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height) }));
      const btns = [...document.querySelectorAll('button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).map((e) => { const r = e.getBoundingClientRect(); const cx = Math.round(r.x + r.width / 2), cy = Math.round(r.y + r.height / 2); const hit = document.elementFromPoint(cx, cy); return { label: (e.textContent || '').trim().slice(0, 18), cx, cy, w: Math.round(r.width), hitOk: !!(hit && (hit === e || e.contains(hit))) }; });
      return { scale: vv ? vv.scale : null, panels: vis.slice(0, 4), buttons: btns.slice(0, 6) };
    }).catch((e) => ({ err: String(e).slice(0, 60) }));
    out.menus.push({ tapped: mb, state: st });
    // اقفل بأي زرار إغلاق أو Esc
    await p.keyboard.press('Escape'); await sleep(500);
  }
  // السواقة: pinch حقيقي لازم يفضل 1.00
  const playBtn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; }).catch(() => null);
  out.playBtn = playBtn;
  if (playBtn) await tapXY(playBtn.x, playBtn.y);
  await sleep(800);
  await p.keyboard.down('KeyW'); await sleep(1200);
  out.steps.push({ step: 'driving_scale_before', scale: await scale() });
  await pinch(195, 420, 60, 220);
  out.steps.push({ step: 'driving_scale_after_pinch', scale: await scale() });
  await p.keyboard.up('KeyW');
  out.lobbyVisibleAfter = await p.evaluate(() => { const l = document.querySelector('#lobby'); return !!(l && l.getBoundingClientRect().width > 0); }).catch(() => null);
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
