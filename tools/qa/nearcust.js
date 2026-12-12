'use strict';
/* qa4/nearcust.js — توزيع الزباين المستنيين حول العربية على مسافات مختلفة (b181) */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PTS = [[-420,0],[-300,0],[-180,0],[-60,0],[60,0],[180,0],[300,0],[420,0],[-300,-120],[0,-120],[300,-120],[-300,120],[0,120],[300,120]];
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(300); if (await p.evaluate(() => !!(window.__qa && document.querySelector('#lobby'))).catch(() => false)) break; }
  await sleep(800);
  const pt = await p.evaluate(() => { const l = document.querySelector('#lobby [data-mode="play"]'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (pt) await p.mouse.click(pt.x, pt.y);
  await sleep(1200);
  const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(800); }
  const grab = () => p.evaluate(() => { try { const t = window.__qa.pickupTest(); const st = window.__qa.state(); return { st: { x: st.x, z: st.z, job: st.job }, t }; } catch (e) { return { err: String(e.message).slice(0, 100) }; } });
  const out = { build: null, rows: [], errs };
  out.build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  out.spawn = await grab();
  const near = (spots, x, z, r) => (spots || []).filter((s) => Math.hypot(s.x - x, s.z - z) <= r).length;
  for (const [x, z] of PTS) {
    await p.evaluate((x, z) => { try { window.__qa.teleport(x, z, 0, 0); window.__qa.step(6, 16.7); } catch (e) {} }, x, z).catch(() => {});
    await sleep(150);
    const g = await grab();
    if (g.err || !g.t || g.t.fail) { out.rows.push({ at: [x, z], err: g.err || (g.t && g.t.fail) }); continue; }
    out.rows.push({ at: [x, z], taxi: [g.st.x, g.st.z], waiting: g.t.count, within100: near(g.t.spots, x, z, 100), within200: near(g.t.spots, x, z, 200), within300: near(g.t.spots, x, z, 300), ok: g.t.pass });
  }
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
