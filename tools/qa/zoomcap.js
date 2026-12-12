'use strict';
/* qa4/zoomcap.js — سقف الزوم في اللوبي: setPageScaleFactor 4 لازم يرجع 3.00؛ وكل قائمة بتحميل نضيف. */
const puppeteer = require('puppeteer-core');
const GAME = process.argv[2] || 'https://zayroclips.github.io/cairo-taxi/';
const MENU = process.argv[3] || '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  const client = await p.target().createCDPSession();
  await p.goto(GAME, { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 220; i++) { await sleep(300); const ok = await p.evaluate(() => { const l = document.querySelector('#lobby'); return !!(l && l.getBoundingClientRect().width > 0); }).catch(() => false); if (ok) break; }
  await sleep(900);
  const out = { build: await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null), scale: {}, menu: null, errs };
  const sc = () => p.evaluate(() => (window.visualViewport ? Math.round(window.visualViewport.scale * 1000) / 1000 : null)).catch(() => null);
  for (const f of [1, 2, 3, 4]) { await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: f }); await sleep(500); out.scale['cdp' + f] = await sc(); }
  await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 }); await sleep(400);
  if (MENU) {
    const btn = await p.evaluate((label) => { const els = [...document.querySelectorAll('#lobby button, #lobby [role=button]')].filter((e) => (e.textContent || '').trim().includes(label)); if (!els.length) return null; const r = els[0].getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width), h: Math.round(r.height) }; }, MENU).catch(() => null);
    out.btn = btn;
    if (btn) {
      const tp = [{ x: btn.x, y: btn.y, radiusX: 6, radiusY: 6, force: 1 }];
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp }); await sleep(900);
      out.menu = await p.evaluate(() => {
        const vis = [...document.querySelectorAll('div,section')].filter((e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.4 && r.width > 200 && r.height > 200; }).map((e) => ({ id: e.id || null, w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height) }));
        const btns = [...document.querySelectorAll('button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0; }).map((e) => { const r = e.getBoundingClientRect(); const cx = Math.round(r.x + r.width / 2), cy = Math.round(r.y + r.height / 2); const hit = document.elementFromPoint(cx, cy); return { label: (e.textContent || '').trim().slice(0, 16), cx, cy, w: Math.round(r.width), h: Math.round(r.height), hitOk: !!(hit && (hit === e || e.contains(hit))) }; });
        return { panels: vis.slice(0, 5), buttons: btns.slice(0, 8) };
      }).catch((e) => ({ err: String(e).slice(0, 60) }));
      await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 3 }); await sleep(400);
      out.menuScale3 = await sc();
    }
  }
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
