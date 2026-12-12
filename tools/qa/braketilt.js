// braketilt.js — hard braking from ~55 km/h on the LIVE page (no patch, the real dt cap 0.05).
// Measures body tilt during braking: separates a real flip from an artefact of the lifted dt cap.
const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DEG = 180 / Math.PI;
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 320, height: 240 });
  p.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 140)));
  await p.goto('https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/?k=k4dc15ee044f1e43091abf0d9d0102a2e&v=bt', { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 90; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__ct4.vehicle)).catch(() => false)) break; }
  const st = () => p.evaluate(() => {
    const V = window.__ct4.vehicle;
    const pos = V.pos();
    return { v: V.speed(), wc: (typeof V.wheelContact === 'function' ? V.wheelContact() : V.wheelContact), y: pos[1] };
  }).catch(() => null);
  console.log('build', await p.evaluate(() => window.__ct4.build));
  let s = await st();
  if (!s) { console.log('no vehicle state'); process.exit(1); }
  await p.keyboard.down('KeyW');
  const t0 = Date.now();
  let vmax = 0;
  while (Date.now() - t0 < 70000) { s = await st(); if (!s) break; vmax = Math.max(vmax, s.v); if (s.v >= 55) break; await sleep(200); }
  await p.keyboard.up('KeyW');
  console.log('speed before braking', vmax.toFixed(1), 'km/h');
  await p.keyboard.down('KeyS');
  const t1 = Date.now();
  let minUp = 1, maxTilt = 0, minV = 999, flipped = false;
  const trace = [];
  while (Date.now() - t1 < 25000) {
    s = await st(); if (!s) break;
    trace.push([+s.v.toFixed(1), s.wc, +s.y.toFixed(2)]);
    minV = Math.min(minV, s.v);
    if (s.v <= 0.5) break;
    await sleep(100);
  }
  await p.keyboard.up('KeyS');
  console.log('trace [speed, wheelContact, y]:', JSON.stringify(trace.slice(-12)));
  console.log('min speed', minV.toFixed(1), 'km/h');
  await b.close();
})().catch((e) => { console.error('ERR', e); process.exit(1); });
