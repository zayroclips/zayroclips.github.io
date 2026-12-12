'use strict';
const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage();
  const reqs = []; p.on('request', (r) => { const u = r.url(); if (/bundle\./.test(u)) reqs.push(u.split('/').pop()); });
  await p.goto(process.argv[2], { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 60; i++) { await sleep(300); if (await p.evaluate(() => !!window.__qa).catch(() => false)) break; }
  const out = await p.evaluate(() => ({ build: (window.__qa && window.__qa.state().build) || null, srcs: [...document.querySelectorAll('script[src]')].map((s) => s.src.split('/').pop()) })).catch(() => null);
  console.log(JSON.stringify({ reqs, out }));
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
