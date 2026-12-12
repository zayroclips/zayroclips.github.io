'use strict';
/* qa4/throttle.js — تحميل على شبكة مخنوقة (1.4 ميجابت / 150 مللي) وعدّ الـreloads */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const SECS = Number(process.argv[3] || 100);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const client = await p.target().createCDPSession();
  await client.send('Network.enable');
  await client.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: Math.round(1.4 * 1024 * 1024 / 8), uploadThroughput: Math.round(0.7 * 1024 * 1024 / 8), connectionType: 'cellular3g' });
  const navs = []; const errs = []; const reqs = [];
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) navs.push({ t: Date.now(), url: f.url() }); });
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 100)));
  p.on('response', (r) => reqs.push({ u: r.url().split('/').pop().slice(0, 40), s: r.status() }));
  const t0 = Date.now();
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 90000 }).catch((e) => errs.push('goto:' + e.message.slice(0, 60)));
  const marks = [];
  for (let i = 0; i < SECS; i++) {
    await sleep(1000);
    const st = await p.evaluate(() => {
      const l = document.querySelector('#lobby'); const lb = l && l.getBoundingClientRect().width > 0;
      const txt = (document.body.innerText || '').replace(/\n+/g, ' | ');
      const btn = [...document.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().width > 0).map((x) => (x.textContent || '').trim().slice(0, 20));
      return { lobby: lb, build: (window.__qa && window.__qa.state) ? (() => { try { return window.__qa.state().build; } catch (e) { return null; } })() : null, txt: txt.slice(0, 140), btns: btn.slice(0, 6) };
    }).catch(() => null);
    if (st && (i === 0 || st.lobby !== (marks[marks.length - 1] || {}).lobby)) marks.push({ sec: i + 1, ...st });
    if (st && i % 20 === 0) marks.push({ sec: i + 1, ...st });
    if (navs.length > 1) break;
  }
  const out = { url: URL_, secs: SECS, navs: navs.length, navDetail: navs.map((n) => n.url.slice(-40)), requests: reqs.length, errs: errs.slice(0, 6), marks: marks.slice(-6), elapsedS: Math.round((Date.now() - t0) / 1000) };
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
