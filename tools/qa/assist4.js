'use strict';
/* qa4/assist4.js — مساعدة الاقتراب بمفاتيح حقيقية (بدون driveTo) — A/B على assistOn */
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
  // ابدأ مهمة pickup بالضغط على صف البانل
  const row = await p.evaluate(() => { const pn = document.getElementById('paxPanel'); if (!pn) return null; const kid = [...pn.children].find((c) => c.getBoundingClientRect().width > 40); if (!kid) return null; const r = kid.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), t: (kid.innerText || '').slice(0, 24) }; }).catch(() => null);
  if (row) { await p.mouse.click(row.x, row.y).catch(() => {}); await sleep(1500); }
  // اختار الزبون برمجيًا (choose) عشان c.pick يتحدد
  const chosen = await p.evaluate(() => {
    const q = window.__qa, s = q.state();
    const w = window.__ct4.waiting().filter((x) => x.axis === 'x').sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0];
    if (!w) return null;
    let ok = false; try { ok = window.__ct4.pax().choose(w.id); } catch (e) { return { err: String(e.message) }; }
    return { id: w.id, x: w.x, z: w.z, type: w.type, street: w.street, ok, job: q.state().job };
  }).catch((e) => ({ err: String(e.message).slice(0, 60) }));
  // اختار زبون على شارع محور x
  const info = await p.evaluate(() => {
    const w = window.__ct4.waiting().filter((x) => x.axis === 'x');
    const q = window.__qa; const s = q.state();
    const t = w.sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0];
    return t ? { x: t.x, z: t.z, type: t.type, street: t.street } : null;
  }).catch(() => null);
  if (!info) { console.log(JSON.stringify({ errs, error: 'no pax on x street' })); await b.close(); return; }
  const out = { chosen, pax: info, trials: [] };
  for (const on of [true, false]) {
    const r = await p.evaluate((on, px, pz) => {
      const q = window.__qa, o = {};
      const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
      try { if (window.__ct4.assistOn) window.__ct4.assistOn(on); } catch (e) {}
      // ابدأ 28م شرق الزبون وعلى جانب 8م، والعربية بتبص ناحية -x
      q.teleport(px + 55, pz + 8, 0, -Math.PI / 2);
      q.step(10, 16.7);
      const s0 = q.state();
      o.h0 = Math.round(s0.heading * 1000) / 1000; o.d0 = Math.round(Math.hypot(px - s0.x, pz - s0.z) * 10) / 10;
      key('ArrowUp', true);
      const tr = [];
      for (let i = 0; i < 22; i++) {
        for (let j = 0; j < 2; j++) { const sp = Math.abs(q.state().speed); key('ArrowUp', sp < 11); key('ArrowDown', sp > 15); q.step(1, 400); }
        const s = q.state();
        tr.push({ d: Math.round(Math.hypot(px - s.x, pz - s.z) * 10) / 10, h: Math.round(s.heading * 1000) / 1000, v: Math.round(Math.abs(s.speed) * 10) / 10 });
      }
      key('ArrowDown', false);
      key('ArrowUp', false);
      const s1 = q.state();
      o.h1 = Math.round(s1.heading * 1000) / 1000; o.d1 = Math.round(Math.hypot(px - s1.x, pz - s1.z) * 10) / 10;
      o.minD = Math.min(...tr.map((x) => x.d));
      o.tr = tr;
      return o;
    }, on, info.x, info.z).catch((e) => ({ error: String(e.message).slice(0, 80) }));
    out.trials.push({ assistOn: on, ...r });
    await sleep(300);
  }
  console.log(JSON.stringify({ out, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
