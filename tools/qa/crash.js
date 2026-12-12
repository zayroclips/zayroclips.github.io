'use strict';
/* qa4/crash.js — الخبطة: بنزين لحد ما العربية تخبط، ونقيس المخالفات والتوست */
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
  await sleep(1000);
  const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(700); }
  const build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  const stalls = await p.evaluate(() => { try { return window.__ct4 && window.__ct4.stalls ? 'exists' : 'missing'; } catch (e) { return 'err'; } });
  const res = await p.evaluate(() => {
    const q = window.__qa, out = { log: [] };
    const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
    const txt = () => (document.body.innerText || '').replace(/\n+/g, ' | ');
    const s0 = q.state();
    out.before = { viols: s0.viols, dmg: s0.dmg, money: s0.money };
    key('ArrowUp', true);
    let toast = null, maxKmh = 0;
    for (let t = 1; t <= 60; t++) {
      for (let i = 0; i < 3; i++) q.step(3, 333);
      const s = q.state(), h = txt();
      const kmh = Math.round(Math.abs(s.speed) * 10) / 10; if (kmh > maxKmh) maxKmh = kmh;
      if (!toast && /خبطة|الضرر/.test(h)) toast = { t, h: h.slice(0, 200) };
      if (t % 10 === 0 || s.viols !== out.before.viols) out.log.push({ t, kmh, viols: s.viols, dmg: Math.round(s.dmg * 10) / 10, money: s.money });
      if (t > 20 && s.viols > out.before.viols && toast) break;
    }
    key('ArrowUp', false);
    const s1 = q.state();
    out.after = { viols: s1.viols, dmg: Math.round(s1.dmg * 10) / 10, money: s1.money };
    out.maxKmh = maxKmh; out.toast = toast; out.dmgToast = /الضرر\s*\d+%/.test(txt()) ? (txt().match(/الضرر\s*\d+%/) || [])[0] : null;
    return out;
  }).catch((e) => ({ error: String(e.message).slice(0, 100) }));
  console.log(JSON.stringify({ build, stalls, res, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
