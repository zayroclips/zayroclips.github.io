'use strict';
/* qa4/panel2.js — البانل على اللينك العادي: زر التوجل، الظهور بعد وقت، وأي عنصر فيه 6 صفوف */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/local/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }).catch(async () => puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }));
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 120; i++) { await sleep(300); if (await p.evaluate(() => !!document.querySelector('#lobby')).catch(() => false)) break; }
  await sleep(1000);
  const pt = await p.evaluate(() => { const l = document.querySelector('#lobby [data-mode="play"]'); if (!l) return null; const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (pt) await p.mouse.click(pt.x, pt.y);
  await sleep(1500);
  const ip = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).catch(() => null);
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(1200); }
  const snap = () => p.evaluate(() => {
    const g = (id) => { const e = document.getElementById(id); if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { w: Math.round(r.width), h: Math.round(r.height), display: cs.display, vis: cs.visibility, rows: e.children.length, txt: (e.innerText || '').replace(/\n+/g, ' | ').slice(0, 120) }; };
    const lists = [...document.querySelectorAll('div,ul,section')].filter((e) => e.children.length >= 5 && e.children.length <= 8 && e.getBoundingClientRect().width > 100).map((e) => ({ id: e.id || '(no-id)', cls: (e.className || '').toString().slice(0, 24), n: e.children.length, w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height), txt: (e.innerText || '').replace(/\n+/g, ' | ').slice(0, 100) }));
    return { typeWords: /عادي|عيلة|بعيد|مستعجل/.test(document.body.innerText || ''), paxPanel: g('paxPanel'), paxToggle: g('paxToggle'), job: g('job'), ct4: window.__ct4 ? Object.keys(window.__ct4) : null, qa: window.__qa ? Object.keys(window.__qa).length : 0, lists: lists.slice(0, 5) };
  }).catch((e) => ({ error: String(e.message).slice(0, 80) }));
  const s1 = await snap();
  await sleep(6000);
  const s2 = await snap();
  // جرّب زر التوجل لو موجود بأبعاد
  let afterToggle = null;
  if (s2.paxToggle && s2.paxToggle.w > 0) {
    const t = await p.evaluate(() => { const e = document.getElementById('paxToggle'); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await p.mouse.click(t.x, t.y).catch(() => {});
    await sleep(1500);
    afterToggle = await snap();
  }
  console.log(JSON.stringify({ url: URL_, s1, s2, afterToggle, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
