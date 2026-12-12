'use strict';
/* qa4/onboard.js — شاشة التعريف بأول تشغيل: بتظهر؟ كام خطوة؟ الزراير شغالة؟ بتختفي بعد كده ومش بترجع؟ */
const puppeteer = require('puppeteer-core');
const GAME = process.argv[2] || 'https://zayroclips.github.io/cairo-taxi/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  const client = await p.target().createCDPSession();
  await p.goto(GAME, { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 200; i++) { await sleep(300); const ok = await p.evaluate(() => { const l = document.querySelector('#lobby'); return !!(l && l.getBoundingClientRect().width > 0) || !!document.querySelector('[id*=intro],[class*=intro],[id*=onboard],[class*=onboard],[id*=tutorial],[class*=tutorial]'); }).catch(() => false); if (ok) break; }
  await sleep(900);
  const out = { url: GAME, build: await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null), steps: [], errs };
  const scan = () => p.evaluate(() => {
    const cands = [...document.querySelectorAll('div,section')].filter((e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.5 && r.width > 250 && r.height > 250; }).map((e) => ({ id: e.id || null, cls: String(e.className).slice(0, 30), w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height), text: (e.innerText || '').trim().slice(0, 120) }));
    const btns = [...document.querySelectorAll('button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).map((e) => { const r = e.getBoundingClientRect(); return { label: (e.textContent || '').trim().slice(0, 20), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width), h: Math.round(r.height) }; });
    const lobby = document.querySelector('#lobby');
    return { panels: cands.slice(0, 4), buttons: btns.slice(0, 8), lobbyOpen: !!(lobby && lobby.getBoundingClientRect().width > 0), ss: (() => { try { return Object.keys(localStorage).filter((k) => /intro|onboard|seen|first|tut/i.test(k)).map((k) => k + '=' + localStorage.getItem(k)); } catch (e) { return []; } })() };
  }).catch((e) => ({ err: String(e).slice(0, 60) }));
  out.steps.push({ step: 'first_load', s: await scan() });
  const tap = async (x, y) => { const t = [{ x, y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: t }); await sleep(800); };
  for (let k = 0; k < 6; k++) {
    const s = await scan();
    if (s.lobbyOpen && !s.panels.some((x) => x.text && x.text.length > 20 && x.id !== 'hud')) break;
    const next = (s.buttons || []).find((x) => /التالي|تالي|ابدأ|تم|موافق|يلا|skip|تخطي|إغلاق|✕/.test(x.label)) || (s.buttons || [])[0];
    if (!next) break;
    await tap(next.x, next.y);
    out.steps.push({ step: 'tap_' + (next.label || '?'), s: await scan() });
  }
  // إعادة تحميل: هل شاشة التعريف بترجع؟
  await p.reload({ waitUntil: 'domcontentloaded' });
  await sleep(2500);
  out.afterReload = await scan();
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
