'use strict';
/* qa4/idletest.js — جلسة لعب خاملة بدون أي __qa.step: هل الصفحة بتعمل reload لوحدها؟ */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const SECS = Number(process.argv[3] || 110);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const navs = []; const errs = [];
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) navs.push({ t: Date.now(), url: f.url().slice(-30) }); });
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 100)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('#lobby'))).catch(() => false)) break; }
  await sleep(700);
  const pt = await p.evaluate(() => { const l = document.querySelector('#lobby [data-mode="play"]'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (pt) await p.mouse.click(pt.x, pt.y);
  await sleep(1000);
  const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(700); }
  const build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  const before = navs.length; const log = [];
  for (let i = 0; i < SECS; i++) {
    await sleep(1000);
    if (navs.length > before) { log.push({ sec: i + 1, reload: true }); break; }
    if (i % 15 === 0) {
      const s = await p.evaluate(() => { try { const st = window.__qa.state(); const f = document.querySelector('canvas'); return { job: st.job, build: st.build, paused: st.paused, fps: window.__qa.fpsProbe ? null : null }; } catch (e) { return { err: String(e.message).slice(0, 50) }; } }).catch(() => null);
      log.push({ sec: i + 1, ...s });
    }
  }
  console.log(JSON.stringify({ build, navs: navs.length - before, errs: errs.slice(0, 4), log }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
