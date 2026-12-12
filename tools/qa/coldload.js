'use strict';
/* qa4/coldload.js — الوزن الحقيقي للتحميل البارد: كل الطلبات والبايتات على السلك (bundle + wasm + أصول) */
const puppeteer = require('puppeteer-core');
const GAME = process.argv[2] || 'https://zayroclips.github.io/cairo-taxi/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const EXTRA = Number(process.argv[3] || 12); // ثواني إضافية بعد ظهور اللوبي عشان الـwasm/الفيزيا تتحمّل
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const client = await p.target().createCDPSession();
  await client.send('Network.enable');
  try { await client.send('Network.setBypassServiceWorker', { bypass: true }); } catch (e) { }
  const reqs = new Map();
  client.on('Network.requestWillBeSent', (e) => reqs.set(e.requestId, { url: e.request.url, type: e.type }));
  client.on('Network.responseReceived', (e) => { const r = reqs.get(e.requestId); if (r) { r.status = e.response.status; r.mime = e.response.mimeType; r.enc = e.response.encodedDataLength; r.hdr = e.response.headers['content-length'] || e.response.headers['Content-Length']; } });
  client.on('Network.loadingFinished', (e) => { const r = reqs.get(e.requestId); if (r) r.bytes = e.encodedDataLength; });
  const t0 = Date.now();
  await p.goto(GAME, { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 260; i++) { await sleep(300); const ok = await p.evaluate(() => { const l = document.querySelector('#lobby'); return !!(l && l.getBoundingClientRect().width > 0) || !!(window.__ct4 && window.__ct4.build); }).catch(() => false); if (ok) break; }
  await sleep(EXTRA * 1000);
  const tReady = Date.now() - t0;
  const list = [...reqs.values()].filter((r) => r.url && !r.url.startsWith('data:'));
  const total = list.reduce((a, r) => a + (r.bytes || 0), 0);
  const byType = {};
  for (const r of list) { const k = r.type || 'other'; byType[k] = byType[k] || { n: 0, bytes: 0 }; byType[k].n++; byType[k].bytes += (r.bytes || 0); }
  const big = list.filter((r) => (r.bytes || 0) > 50000).map((r) => ({ url: r.url.split('/').pop(), type: r.type, mime: r.mime, bytes: r.bytes, status: r.status }));
  console.log(JSON.stringify({ url: GAME, tReadyMs: tReady, requests: list.length, totalBytes: total, totalMB: Math.round(total / 1048576 * 100) / 100, byType, big, failed: list.filter((r) => r.status >= 400).map((r) => r.status + ' ' + r.url), build: await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null) }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
