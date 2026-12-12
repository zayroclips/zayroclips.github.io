'use strict';
const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage();
  await p.goto(process.argv[2], { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 60; i++) { await sleep(300); if (await p.evaluate(() => !!window.__qa).catch(() => false)) break; }
  const k = await p.evaluate(() => ({ qa: Object.keys(window.__qa).sort(), ct4: Object.keys(window.__ct4 || {}).sort() })).catch(() => null);
  console.log(JSON.stringify(k));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
