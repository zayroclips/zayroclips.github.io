'use strict';
/* qa4/reloadtest.js — هل الصفحة بتعمل reload في نص المشوار لما إصدار جديد ينزل؟ */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const SECS = Number(process.argv[3] || 100);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  let fake = false; const verHits = [];
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    const u = r.url();
    if (/version\.json/.test(u)) {
      verHits.push({ t: Date.now(), fake });
      if (fake) return r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ build: 'b999', at: new Date().toISOString() }) }).catch(() => {});
      return r.continue().catch(() => {});
    }
    r.continue().catch(() => {});
  });
  const navs = []; const errs = [];
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) navs.push(Date.now()); });
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 100)));
  const t0 = Date.now();
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch((e) => errs.push('goto:' + e.message.slice(0, 50)));
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('#lobby'))).catch(() => false)) break; }
  await sleep(800);
  const pt = await p.evaluate(() => { const l = document.querySelector('#lobby [data-mode="play"]'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (pt) await p.mouse.click(pt.x, pt.y);
  await sleep(1000);
  const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(700); }
  const trip0 = await p.evaluate(() => { const q = window.__qa; const t = q.pickupTest(), s0 = q.state(); const sp = (t.spots || []).slice().sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0]; if (sp) { q.teleport(sp.x, sp.z, 0, 0); q.step(120, 16.7); } const s = q.state(); const hud = (document.body.innerText || '').replace(/\n+/g, ' | '); return { job: s.job, build: s.build, hud: hud.slice(0, 150) }; }).catch((e) => ({ err: String(e.message).slice(0, 80) }));
  console.log('TRIP', JSON.stringify(trip0));
  const before = navs.length;
  fake = true;  // من هنا أي طلب version.json بيرجع إصدار جديد
  const log = [];
  for (let i = 0; i < SECS; i++) {
    await sleep(1000);
    if (navs.length > before) {
      const at = Date.now();
      log.push({ sec: i + 1, reload: true });
      console.log('RELOAD at sec', i + 1);
      break;
    }
    if (i % 10 === 0) {
      const st = await p.evaluate(() => { const q = window.__qa; try { const s = q.state(); const hud = (document.body.innerText || '').replace(/\n+/g, ' | '); return { job: s.job, build: s.build, hud: hud.slice(0, 120) }; } catch (e) { return { err: String(e.message).slice(0, 60) }; } }).catch(() => null);
      log.push({ sec: i + 1, ...st });
      console.log('T', i + 1, JSON.stringify(st));
    }
  }
  console.log(JSON.stringify({ navs: navs.length, navsBefore: before, verHits: verHits.length, verHitsAfterFake: verHits.filter((v) => v.fake).length, errs: errs.slice(0, 4), log }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
