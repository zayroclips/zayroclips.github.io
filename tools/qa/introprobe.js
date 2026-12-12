'use strict';
/* qa4/introprobe.js — تايم لاين دقيق لشاشة البداية: النص + الأزرار + الحجم + pointer-events */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const TAG = process.argv[3] || 'iprobe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const snap = () => p.evaluate(() => {
    const g = (id) => document.getElementById(id);
    const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { w: Math.round(r.width), h: Math.round(r.height), pe: cs.pointerEvents, disp: cs.display, vis: cs.visibility, op: Number(cs.opacity).toFixed(2) }; };
    const intro = g('intro');
    const btns = intro ? [...intro.querySelectorAll('button')].map((x) => ({ t: (x.textContent || '').trim().slice(0, 20), ...box(x) })) : [];
    const lobby = document.querySelector('#lobby');
    const pn = g('paxPanel');
    return {
      intro: box(intro), introText: intro ? (intro.innerText || '').replace(/\n+/g, ' / ').slice(0, 90) : null, btns,
      lobby: box(lobby), panel: box(pn),
      playBtns: [...document.querySelectorAll('[data-mode="play"]')].map((x) => ({ t: (x.textContent || '').trim().slice(0, 16), ...box(x) })),
      ls: Object.entries(localStorage).map(([k, v]) => k + '=' + String(v).slice(0, 24)),
    };
  }).catch(() => null);
  const log = [];
  const t0 = Date.now();
  for (let i = 0; i < 24; i++) { await sleep(500); log.push({ t: ((Date.now() - t0) / 1000).toFixed(1), ...(await snap()) }); if (i === 7) await p.screenshot({ path: `/downloads/${TAG}-a4s.png` }).catch(() => {}); }
  // دوس أول زرار ظاهر جوه intro، ولو مفيش دوس play
  const clickable = await p.evaluate(() => {
    const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 10 && r.height > 10 && cs.display !== 'none' && cs.visibility !== 'hidden' && cs.pointerEvents !== 'none'; };
    const pick = (els) => els.find(vis);
    const i = document.getElementById('intro');
    let el = i ? pick([...i.querySelectorAll('button')]) : null;
    let where = 'intro';
    if (!el) { el = pick([...document.querySelectorAll('[data-mode="play"]')]); where = 'play'; }
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, t: (el.textContent || '').trim().slice(0, 20), where };
  });
  const clickLog = { clicked: clickable };
  if (clickable) await p.mouse.click(clickable.x, clickable.y).catch(() => {});
  const t1 = Date.now();
  const after = [];
  for (let i = 0; i < 40; i++) {
    await sleep(500);
    after.push({ t: ((Date.now() - t1) / 1000).toFixed(1), ...(await snap()) });
    if (i === 1) await p.screenshot({ path: `/downloads/${TAG}-b1s.png` }).catch(() => {});
    if (i === 19) await p.screenshot({ path: `/downloads/${TAG}-b10s.png` }).catch(() => {});
  }
  await p.screenshot({ path: `/downloads/${TAG}-b20s.png` }).catch(() => {});
  const compact = (arr) => arr.map((x) => ({ t: x.t, iw: x.intro && x.intro.w, pe: x.intro && x.intro.pe, disp: x.intro && x.intro.disp, op: x.intro && x.intro.op, txt: x.introText, btns: (x.btns || []).map((y) => y.t + ':' + y.w), lobby: x.lobby && x.lobby.w, panel: x.panel && x.panel.w, ls: x.ls }));
  console.log(JSON.stringify({ url: URL_, clickLog, before: compact(log), after: compact(after), errs }, null, 0));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
