'use strict';
/* qa4/listqa.js — يسرد كل دوال __qa الموجودة على مسار QA */
const puppeteer = require('puppeteer-core');
const URL_ = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 80; i++) { await sleep(300); if (await p.evaluate(() => !!window.__qa).catch(() => false)) break; }
  const out = await p.evaluate(() => {
    const q = window.__qa || {};
    const keys = Object.keys(q).sort();
    const types = {}; keys.forEach((k) => { types[k] = typeof q[k]; });
    return { keys, types, build: q.build ? (typeof q.build === 'function' ? q.build() : q.build) : null };
  });
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
