'use strict';
/* qa4/save2.js — حفظ الحالة: اكسب فلوس + ضرر، بعدين reload وقارن */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  const enter = async () => {
    await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
    for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('#lobby'))).catch(() => false)) break; }
    await sleep(700);
    const pt = await p.evaluate(() => { const l = document.querySelector('#lobby [data-mode="play"]'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
    if (pt) await p.mouse.click(pt.x, pt.y);
    await sleep(1200);
    const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
    if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(800); }
  };
  await enter();
  const before = await p.evaluate(() => {
    const q = window.__qa, o = {};
    o.build = q.state().build;
    // مشوار سريع بالتليمبورت لكسب فلوس
    const t0 = q.pickupTest(), s0 = q.state();
    const sp = ((t0 && t0.spots) || [])[0];
    if (sp) { q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7); const g = q.goal(); if (g) { q.teleport(g.x, g.z, 0, 0); for (let i = 0; i < 80 && q.state().job !== 'done'; i++) q.step(1, 167); } }
    // خبطة
    const key = (c, d) => window.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, bubbles: true }));
    key('ArrowUp', true); for (let i = 0; i < 30; i++) { for (let j = 0; j < 3; j++) q.step(1, 300); if (q.state().dmg > 0.3) break; } key('ArrowUp', false);
    const s = q.state();
    o.money = s.money; o.trips = s.trips; o.dmg = Math.round(s.dmg * 100) / 100; o.fuel = Math.round(s.fuel * 10) / 10; o.combo = s.combo;
    let ls = {}; try { for (const k of Object.keys(localStorage)) ls[k] = String(localStorage.getItem(k)).slice(0, 80); } catch (e) {}
    o.ls = ls;
    return o;
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  await enter();
  const after = await p.evaluate(() => {
    const q = window.__qa, s = q.state();
    let ls = {}; try { for (const k of Object.keys(localStorage)) ls[k] = String(localStorage.getItem(k)).slice(0, 80); } catch (e) {}
    return { money: s.money, trips: s.trips, dmg: Math.round(s.dmg * 100) / 100, fuel: Math.round(s.fuel * 10) / 10, combo: s.combo, ls };
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  console.log(JSON.stringify({ before, after, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
