'use strict';
/* qa4/savecrash.js — تكلفة التصليح بعد خبطة + حفظ/استرجاع بعد reload */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('#lobby'))).catch(() => false)) break; }
  await sleep(700);
  const pt = await p.evaluate(() => { const l = document.querySelector('#lobby [data-mode="play"]'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (pt) await p.mouse.click(pt.x, pt.y);
  await sleep(1200);
  const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(800); }
  const out = { build: null };
  out.build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  // ١) خبطة لحد ضرر عالي
  const crash = await p.evaluate(() => {
    const q = window.__qa; const o = {};
    const key = (c, d) => window.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, bubbles: true }));
    key('ArrowUp', true);
    for (let i = 0; i < 40; i++) { for (let j = 0; j < 3; j++) q.step(1, 300); if (q.state().dmg > 0.5) break; }
    key('ArrowUp', false);
    const s = q.state();
    o.dmg = Math.round(s.dmg * 100) / 100; o.fuel = Math.round(s.fuel * 10) / 10; o.money = s.money; o.trips = s.trips; o.combo = s.combo;
    const t = (document.body.innerText || '').replace(/\n+/g, ' | ');
    const m = t.match(/تصليح\s*·\s*(\d+)/); o.repairText = m ? Number(m[1]) : null;
    o.hud = t.slice(0, 160);
    return o;
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  out.crash = crash;
  await sleep(500);
  // ٢) reload وقارن
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  for (let i = 0; i < 80; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('#lobby'))).catch(() => false)) break; }
  await sleep(1000);
  const pt2 = await p.evaluate(() => { const l = document.querySelector('#lobby [data-mode="play"]'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (pt2) await p.mouse.click(pt2.x, pt2.y);
  await sleep(1500);
  const after = await p.evaluate(() => {
    const q = window.__qa; const s = q.state();
    let ls = {}; try { for (const k of Object.keys(localStorage)) ls[k] = String(localStorage.getItem(k)).slice(0, 60); } catch (e) {}
    return { dmg: Math.round(s.dmg * 100) / 100, fuel: Math.round(s.fuel * 10) / 10, money: s.money, trips: s.trips, combo: s.combo, ls };
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  out.afterReload = after;
  console.log(JSON.stringify({ out, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
