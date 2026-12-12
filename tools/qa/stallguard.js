'use strict';
/* qa4/stallguard.js — حارس التعليق: نحجب الباندل ونعدّ التنقلات والرسالة */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const SECS = Number(process.argv[3] || 105);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.setRequestInterception(true);
  p.on('request', (r) => { if (/bundle\..*\.qa\.js/.test(r.url())) r.abort().catch(() => {}); else r.continue().catch(() => {}); });
  const navs = []; const errs = [];
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) navs.push(Date.now()); });
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 100)));
  const t0 = Date.now();
  p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch((e) => errs.push('goto:' + e.message.slice(0, 50)));
  const marks = []; let lastTxt = '';
  for (let i = 0; i < SECS; i++) {
    await sleep(1000);
    const st = await p.evaluate(() => {
      const txt = (document.body.innerText || '').replace(/\n+/g, ' | ');
      const btns = [...document.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().width > 0).map((x) => (x.textContent || '').trim().slice(0, 24));
      return { txt: txt.slice(0, 220), btns: btns.slice(0, 8) };
    }).catch(() => null);
    if (st && st.txt !== lastTxt) { lastTxt = st.txt; marks.push({ sec: i + 1, navs: navs.length, txt: st.txt, btns: st.btns }); }
    if (navs.length > 1) break;
  }
  console.log(JSON.stringify({ url: URL_, navs: navs.length, errs: errs.slice(0, 5), marks: marks.slice(-8), elapsedS: Math.round((Date.now() - t0) / 1000) }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
