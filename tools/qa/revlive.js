// revlive.js — the reported bug: after braking from ~55 km/h the car goes into reverse.
// Runs on a read-only-patched copy of the LIVE bundle: physics untouched (real dt cap 0.05,
// real 4-substep loop). Only adds a read hook for the body quaternion, so tilt is measurable.
// Because the sim advances 0.05 s per rendered frame here, this is slow but faithful.
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), https = require('https');
const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DEG = 180 / Math.PI;
const EXPECT = process.argv[2] || null;
const get = (u) => new Promise((res, rej) => https.get(u, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(Buffer.concat(c).toString())); }).on('error', rej));
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';

(async () => {
  const html = await get(GAME + '?k=' + KEY + '&v=revlive');
  const bn = (html.match(/bundle\.b\d+\.js/) || [])[0];
  const js = await get(GAME + bn);
  const b = js.match(/__ct4=\{build:"(b\d+)"/);
  const build = b[1];
  if (EXPECT && build !== EXPECT) { console.log('FAIL tag', build, '!=', EXPECT); process.exit(1); }
  const w = js.match(/([\w$]+)\.update\(([\w$]+),([\w$]+)\),([\w$]+)\.step\(\)/);
  const taxi = w[1];
  const out = js.replace('__ct4={build:"' + build + '"', '__ct4={build:"' + build +
    '",__st:()=>{const r=' + taxi + '.body.rotation(),v=' + taxi + '.body.linvel();return{qx:r.x,qy:r.y,qz:r.z,qw:r.w,vx:v.x,vy:v.y,vz:v.z}}' +
    ',__tp:(x,z,yaw,v)=>{try{' + taxi + '.body.setTranslation({x:x,y:1.2,z:z},true);' +
    taxi + '.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);' +
    taxi + '.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);' +
    taxi + '.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
  if (out.indexOf('__st') < 0) throw new Error('hooks not applied');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct4rl-'));
  fs.writeFileSync(path.join(dir, 'bundle.local.js'), out);
  fs.writeFileSync(path.join(dir, 'index.html'), html.replace(/bundle\.b\d+\.js/, 'bundle.local.js'));
  const srv = await new Promise((r) => { const s = http.createServer((q, res) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(dir, p), (e, bb) => { if (e) { res.writeHead(404); return res.end('x'); } res.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(bb); }); }); s.listen(0, '127.0.0.1', () => r(s)); });
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 320, height: 240 });
  page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 140)));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/index.html?k=' + KEY + '&v=revlive', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 90; i++) { await sleep(500); if (await page.evaluate(() => !!(window.__ct4 && window.__ct4.__st)).catch(() => false)) break; }
  await page.evaluate(() => { try { window.__ct4.pad && window.__ct4.pad(!0); } catch (e) {} });
  await sleep(1500);
  console.log('build', build, '(live physics: dt cap 0.05, 4 substeps)');

  const st = () => page.evaluate(() => {
    const s = window.__ct4.__st();
    const pos = window.__ct4.vehicle.pos();
    return { q: s, kmh: window.__ct4.vehicle.speed(), y: pos[1], x: pos[0], z: pos[2] };
  });
  const tiltOf = (q) => Math.acos(Math.max(-1, Math.min(1, 1 - 2 * (q.qx * q.qx + q.qz * q.qz)))) * DEG;

  // accelerate with throttle (real input) up to ~55 km/h
  await page.evaluate(() => window.__ct4.__tp(500, -60, 0, 0));
  await sleep(800);
  await page.keyboard.down('KeyW');
  const t0 = Date.now();
  let v = 0;
  while (Date.now() - t0 < 90000) { const s = await st(); v = s.kmh; if (v >= 55) break; await sleep(150); }
  await page.keyboard.up('KeyW');
  console.log('speed before braking', v.toFixed(1), 'km/h');

  await page.keyboard.down('KeyS');
  const t1 = Date.now();
  let maxTiltBrake = 0, maxTiltRev = 0, phase = 'brake', flipped = false, minV = 999, trace = [];
  while (Date.now() - t1 < 80000) {
    const s = await st();
    const t = tiltOf(s.q);
    if (phase === 'brake') { maxTiltBrake = Math.max(maxTiltBrake, t); if (s.kmh <= 1.0) phase = 'reverse'; }
    else maxTiltRev = Math.max(maxTiltRev, t);
    if (t > 90) flipped = true;
    minV = Math.min(minV, s.kmh);
    trace.push([+s.kmh.toFixed(1), +t.toFixed(1), +s.y.toFixed(2)]);
    if (s.kmh <= -6) break;
    await sleep(100);
  }
  await page.keyboard.up('KeyS');
  console.log('max tilt while braking', maxTiltBrake.toFixed(1), 'deg · max tilt while reversing', maxTiltRev.toFixed(1), 'deg · min speed', minV.toFixed(1), 'km/h' + (flipped ? ' · FLIPPED' : ''));
  console.log('trace [kmh, tilt, y] tail:', JSON.stringify(trace.slice(-10)));
  await browser.close(); srv.close();
})().catch((e) => { console.error('ERR', e); process.exit(1); });
