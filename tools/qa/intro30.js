'use strict';
/* qa4/intro30.js — بروفايل نضيف: «ابدأ» ثم 30 ثانية من غير لمس */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const TAG = process.argv[3] || 'intro30';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!document.querySelector('[data-mode="play"]')).catch(() => false)) break; }
  await sleep(600);
  const build = await p.evaluate(() => { try { return (window.__ct4 && window.__ct4.build) || null; } catch (e) { return null; } });
  const play = await p.evaluate(() => { const el = document.querySelector('[data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (play) await p.mouse.click(play.x, play.y);
  await sleep(1200);
  const st0 = await p.evaluate(() => { const i = document.getElementById('intro'); const r = i ? i.getBoundingClientRect() : null; return { w: r ? Math.round(r.width) : 0, pe: i ? getComputedStyle(i).pointerEvents : null, ls: Object.keys(localStorage) }; });
  const ip = await p.evaluate(() => { const el = document.getElementById('intro'); if (!el) return null; const bt = el.querySelector('button'); if (!bt) return null; const r = bt.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, t: (bt.textContent || '').trim() }; });
  if (ip) await p.mouse.click(ip.x, ip.y);
  const log = [];
  for (let s = 1; s <= 30; s++) {
    await sleep(1000);
    const r = await p.evaluate(() => {
      const i = document.getElementById('intro'); const rc = i ? i.getBoundingClientRect() : null;
      const pn = document.getElementById('paxPanel'); const pr = pn ? pn.getBoundingClientRect() : null;
      return { w: rc ? Math.round(rc.width) : 0, pe: i ? getComputedStyle(i).pointerEvents : null, disp: i ? getComputedStyle(i).display : null, panel: pr ? Math.round(pr.width) : 0, ls: (localStorage.getItem('ct4intro') || '') };
    }).catch(() => null);
    log.push({ s, ...r });
    if (s === 6 || s === 30) await p.screenshot({ path: `/downloads/${TAG}-s${s}.png` }).catch(() => {});
  }
  const bad = log.filter((x) => x && (x.w > 0 || x.pe !== 'none'));
  console.log(JSON.stringify({ build, url: URL_, introBefore: st0, clicked: ip ? ip.t : null, samples: log.length, badCount: bad.length, firstBad: bad[0] || null, last: log[log.length - 1], errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
