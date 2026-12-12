'use strict';
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 90)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 100; i++) { await sleep(250); if (await p.evaluate(() => !!(window.__qa && document.querySelector('[data-mode="play"]'))).catch(() => false)) break; }
  let ib = null;
  for (let i = 0; i < 40 && !ib; i++) { await sleep(300); ib = await p.evaluate(() => { const i2 = document.getElementById('intro'); if (!i2 || i2.getBoundingClientRect().width < 10) return null; const bt = [...i2.querySelectorAll('button')].find((x) => x.getBoundingClientRect().width > 10); if (!bt) return null; const r = bt.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null); }
  if (ib) await p.mouse.click(ib.x, ib.y).catch(() => {});
  await sleep(900);
  const t = await p.evaluate(() => {
    const q = window.__qa, c4 = window.__ct4, o = { build: q.state().build, lang: localStorage.getItem('ct4.lang') };
    const wl = c4.waiting() || [], s0 = q.state();
    o.waitingN = wl.length;
    const c0 = wl.sort((a, b) => Math.hypot(a.x - s0.x, a.z - s0.z) - Math.hypot(b.x - s0.x, b.z - s0.z))[0];
    o.chosen = c0 ? { id: c0.id, type: c0.type } : null;
    o.jobBefore = q.state().job;
    const ok = c0 ? c4.pax().choose(c0.id) : false;
    o.chooseRet = ok;
    o.jobAfterChoose = q.state().job;
    o.listN = ((c4.pax() || {}).list || []).length;
    if (c0) {
      q.teleport(c0.x, c0.z, 0, 0); q.step(140, 16.7);
      o.jobAfterBoard = q.state().job;
      const g = q.goal();
      o.hasGoal = !!g;
      if (g) {
        q.teleport(g.x, g.z, 0, 0);
        let i = 0; for (; i < 200 && q.state().job !== 'done'; i++) q.step(1, 167);
        o.iterToDone = i; o.jobAtDone = q.state().job;
      }
    }
    const cd = document.getElementById('ct4card');
    o.cardW = cd ? Math.round(cd.getBoundingClientRect().width) : 0;
    o.card = cd ? (cd.innerText || '').replace(/\n+/g, ' | ').slice(0, 360) : null;
    return o;
  }).catch((e) => ({ error: 'eval ' + String(e.message).slice(0, 60) }));
  await p.screenshot({ path: '/downloads/b233-en-trip.png' }).catch(() => {});
  console.log(JSON.stringify({ t, errs }, null, 1));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
