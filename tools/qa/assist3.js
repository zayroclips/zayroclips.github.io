'use strict';
/* qa4/assist3.js — مساعدة الاقتراب: ضغطة على صف البانل => مهمة pickup => قياس على 28م و60م */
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
  const out = { trials: [] };
  out.build = await p.evaluate(() => { try { return window.__qa.state().build; } catch (e) { return null; } });
  // ١) حالة pickup: اضغط صف في البانل
  const panel = await p.evaluate(() => {
    const q = window.__qa; const pn = document.getElementById('paxPanel');
    const r0 = pn ? pn.getBoundingClientRect() : null;
    const kid = pn ? [...pn.children].find((c) => c.getBoundingClientRect().width > 40) : null;
    const b0 = kid ? kid.getBoundingClientRect() : null;
    return { job: q.state().job, panel: r0 ? { w: Math.round(r0.width), h: Math.round(r0.height), n: pn.children.length } : null, row: b0 ? { x: Math.round(b0.x + b0.width / 2), y: Math.round(b0.y + b0.height / 2), t: (kid.innerText || '').slice(0, 30) } : null };
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  out.panelBefore = panel;
  if (panel.row) { await p.mouse.click(panel.row.x, panel.row.y).catch(() => {}); await sleep(1500); }
  const res = await p.evaluate(() => {
    const q = window.__qa, o = { trials: [] };
    const txt = () => (document.body.innerText || '').replace(/\n+/g, ' | ');
    try {
      for (let i = 0; i < 20; i++) { q.step(1, 167); if (q.state().job === 'pickup') break; }
      o.jobNow = q.state().job;
      let ring = q.goal();
      if (!ring) {
        try {
          const L = (window.__ct4.pax ? window.__ct4.pax().list : []) || [];
          const w = (window.__ct4.waiting ? window.__ct4.waiting() : []) || [];
          const top = L.slice().sort((a, b) => a.dist - b.dist)[0];
          const m = top ? w.find((x) => x.type === top.kind && Math.abs(Math.hypot(x.x - q.state().x, x.z - q.state().z) - top.dist) < 25) : null;
          if (m) { ring = { x: m.x, z: m.z }; o.ringFrom = 'waiting/' + top.kind; }
        } catch (e) {}
      }
      o.ring = ring ? [Math.round(ring.x), Math.round(ring.z)] : null;
      if (!ring) { o.hud = txt().slice(0, 150); return o; }
      let paxAxis = 'x';
      try { const w = window.__ct4.waiting(); const m = w.find((x) => Math.abs(x.x - ring.x) < 0.6 && Math.abs(x.z - ring.z) < 0.6); if (m) { paxAxis = m.axis; o.paxStreet = m.street; } } catch (e) {}
      o.street = { axis: paxAxis };
      const lane = ring.z;
      const along = paxAxis;
      for (const cfg of [{ dist: 28, on: true }, { dist: 28, on: false }, { dist: 60, on: true }, { dist: 60, on: false }]) {
        const dist = cfg.dist;
        try { if (window.__ct4.assistOn) window.__ct4.assistOn(cfg.on); } catch (e) {}
        let sx, sz, ex, ez;
        if (along === 'x') { sx = ring.x + dist; sz = lane + 8; ex = ring.x - 40; ez = lane + 8; }
        else { sx = lane + 8; sz = ring.z + dist; ex = lane + 8; ez = ring.z - 40; }
        q.teleport(sx, sz, 0, 0); q.step(6, 16.7);
        const sA = q.state();
        const dA = Math.hypot(ring.x - sA.x, ring.z - sA.z);
        q.driveTo(ex, ez, 20);
        const tr = [];
        let minD = 1e9;
        for (let i = 0; i < 6; i++) { for (let j = 0; j < 2; j++) q.step(1, 400); const s = q.state(); const dd = Math.hypot(ring.x - s.x, ring.z - s.z); if (dd < minD) minD = dd; tr.push({ d: Math.round(Math.hypot(ring.x - s.x, ring.z - s.z) * 10) / 10, h: Math.round(s.heading * 100) / 100, v: Math.round(Math.abs(s.speed) * 10) / 10 }); }
        q.stopDrive();
        const sB = q.state();
        o.trials.push({ dist, on: cfg.on, minD: Math.round(minD * 10) / 10, along, dA: Math.round(dA * 10) / 10, dB: Math.round(Math.hypot(ring.x - sB.x, ring.z - sB.z) * 10) / 10, hA: Math.round(sA.heading * 100) / 100, hB: Math.round(sB.heading * 100) / 100, tr });
      }
      o.assist = (function () { try { return window.__ct4.assistOn ? window.__ct4.assistOn() : null; } catch (e) { return null; } })();
    } catch (e) { o.error = String(e && e.message || e).slice(0, 140); }
    return o;
  }).catch((e) => ({ error: 'eval:' + String(e.message).slice(0, 100) }));
  Object.assign(out, res);
  console.log(JSON.stringify({ out, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
