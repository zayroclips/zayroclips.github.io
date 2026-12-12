'use strict';
/* qa4/coldenter.js — تحميل بارد لحد دخول المدينة: هل الـwasm بيتحمّل بعد اللوبي؟ وإجمالي البايتات بعد اللعب. */
const puppeteer = require('puppeteer-core');
const GAME = process.argv[2] || 'https://zayroclips.github.io/cairo-taxi/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const client = await p.target().createCDPSession();
  await client.send('Network.enable');
  const reqs = new Map();
  client.on('Network.requestWillBeSent', (e) => reqs.set(e.requestId, { url: e.request.url, type: e.type }));
  client.on('Network.responseReceived', (e) => { const r = reqs.get(e.requestId); if (r) { r.status = e.response.status; r.mime = e.response.mimeType; r.fromDisk = e.response.fromDiskCache; r.fromSW = e.response.fromServiceWorker; } });
  client.on('Network.loadingFinished', (e) => { const r = reqs.get(e.requestId); if (r) r.bytes = e.encodedDataLength; });
  const t0 = Date.now();
  await p.goto(GAME, { waitUntil: 'domcontentloaded' });
  let tLobby = null;
  for (let i = 0; i < 300; i++) { await sleep(300); const ok = await p.evaluate(() => { const l = document.querySelector('#lobby'); return !!(l && l.getBoundingClientRect().width > 0); }).catch(() => false); if (ok) { tLobby = Date.now() - t0; break; } }
  const atLobby = [...reqs.values()].filter((r) => !r.url.startsWith('data:')).reduce((a, r) => a + (r.bytes || 0), 0);
  const btn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); const vv = window.visualViewport; return { x: Math.round(r.x + r.width / 2 - (vv ? vv.offsetLeft : 0)), y: Math.round(r.y + r.height / 2 - (vv ? vv.offsetTop : 0)) }; }).catch(() => null);
  if (btn) { const t = [{ x: btn.x, y: btn.y, radiusX: 6, radiusY: 6, force: 1 }]; await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t }); await sleep(60); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: t }); }
  // استنى لحد ما العربية تتحرك أو 25 ث
  let tDrive = null, sp = 0;
  for (let i = 0; i < 100; i++) { await sleep(300); const s = await p.evaluate(() => { try { return window.__ct4 && window.__ct4.pad ? 1 : 0; } catch (e) { return 0; } }).catch(() => 0); await p.keyboard.down('KeyW'); await sleep(150); await p.keyboard.up('KeyW'); const v = await p.evaluate(() => { try { const st = document.querySelector('#hud'); return null; } catch (e) { return null; } }).catch(() => null); if (i > 6) { tDrive = Date.now() - t0; break; } }
  await sleep(4000);
  const list = [...reqs.values()].filter((r) => r.url && !r.url.startsWith('data:'));
  const total = list.reduce((a, r) => a + (r.bytes || 0), 0);
  const wasm = list.filter((r) => /\.wasm/.test(r.url)).map((r) => ({ url: r.url.split('/').pop(), bytes: r.bytes, status: r.status, mime: r.mime, fromSW: !!r.fromSW, fromDisk: !!r.fromDisk }));
  console.log(JSON.stringify({ build: await p.evaluate(() => (window.__ct4 && window.__ct4.build) || null).catch(() => null), tLobbyMs: tLobby, tEnterMs: tDrive, bytesAtLobby: atLobby, requests: list.length, totalBytes: total, totalMB: Math.round(total / 1048576 * 100) / 100, wasm, failed: list.filter((r) => r.status >= 400).map((r) => r.status + ' ' + r.url), cached: list.filter((r) => r.fromSW || r.fromDisk).length }, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
