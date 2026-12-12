'use strict';
/* qa4/intro.js — شاشة التعريف (أول تشغيل): الخطوات، الزراير، الاختفاء، وعدم الرجوع بعد reload. */
const puppeteer = require('puppeteer-core');
const GAME = process.argv[2] || 'https://zayroclips.github.io/cairo-taxi/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  const client = await p.target().createCDPSession();
  const out = { url: GAME, steps: [], errs };
  const tap = async (x, y) => { const t = [{ x, y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: t }); await sleep(700); };
  const scan = () => p.evaluate(() => {
    const el = document.querySelector('#intro');
    const vis = !!(el && el.getBoundingClientRect().width > 0 && getComputedStyle(el).display !== 'none');
    const r = el ? el.getBoundingClientRect() : null;
    const btns = el ? [...el.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().width > 0).map((x) => { const b = x.getBoundingClientRect(); return { label: (x.textContent || '').trim().slice(0, 18), x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2), w: Math.round(b.width), h: Math.round(b.height) }; }) : [];
    return { visible: vis, rect: r ? { w: Math.round(r.width), h: Math.round(r.height) } : null, text: el ? (el.innerText || '').trim().replace(/\n+/g, ' | ').slice(0, 260) : null, buttons: btns, ls: Object.keys(localStorage) };
  }).catch((e) => ({ err: String(e).slice(0, 60) }));
  await p.goto(GAME, { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 200; i++) { await sleep(300); const ok = await p.evaluate(() => { const l = document.querySelector('#lobby'); return !!(l && l.getBoundingClientRect().width > 0); }).catch(() => false); if (ok) break; }
  await sleep(700);
  out.beforePlay = await scan();
  const play = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; }).catch(() => null);
  if (play) await tap(play.x, play.y);
  await sleep(1500);
  out.steps.push({ step: 'intro_shown', s: await scan() });
  for (let k = 0; k < 6; k++) {
    const s = await scan();
    if (!s.visible) break;
    const next = (s.buttons || []).find((x) => /التالي|تالي|يلا|ابدأ|تم|فهمت|موافق|يلا بينا/.test(x.label)) || (s.buttons || [])[0];
    if (!next) break;
    await tap(next.x, next.y);
    out.steps.push({ step: 'tap:' + (next.label || '?'), s: await scan() });
  }
  out.afterIntro = await scan();
  try {
    await p.goto(GAME, { waitUntil: 'domcontentloaded', timeout: 60000 });
  } catch (e) { out.reloadErr = String(e.message).slice(0, 80); }
  await sleep(4000);
  for (let i = 0; i < 20; i++) {
    try { out.afterReload = await scan(); break; } catch (e) { await sleep(500); }
  }
  out.afterReload = out.afterReload || { err: 'unreadable after reload' };
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
