// circletilt.js — steady full-lock circle on the flat pad with CONTINUOUS throttle (no bang-bang),
// real physics (dt cap 0.05). Reports the speed reached and the body tilt during the circle.
// Purpose: measure tilt without the throttle on/off oscillation that the slow frame rate causes.
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), https = require('https');
const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DEG = 180 / Math.PI;
const EXPECT = process.argv[2] || null;
const SECS = Number(process.argv[3] || 20);
const get = (u) => new Promise((res, rej) => https.get(u, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(Buffer.concat(c).toString())); }).on('error', rej));
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';

(async () => {
  const html = await get(GAME + '?k=' + KEY + '&v=ct');
  const bn = (html.match(/bundle\.b\d+\.js/) || [])[0];
  const js = await get(GAME + bn);
  const build = js.match(/__ct4=\{build:"(b\d+)"/)[1];
  if (EXPECT && build !== EXPECT) { console.log('FAIL tag', build, '!=', EXPECT); process.exit(1); }
  const taxi = js.match(/([\w$]+)\.update\(([\w$]+),([\w$]+)\),([\w$]+)\.step\(\)/)[1];
  const out = js.replace('__ct4={build:"' + build + '"', '__ct4={build:"' + build +
    '",__st:()=>{const r=' + taxi + '.body.rotation(),v=' + taxi + '.body.linvel();return{qx:r.x,qy:r.y,qz:r.z,qw:r.w,vx:v.x,vy:v.y,vz:v.z}}' +
    ',__tp:(x,z,yaw,v)=>{try{' + taxi + '.body.setTranslation({x:x,y:1.2,z:z},true);' +
    taxi + '.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);' +
    taxi + '.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);' +
    taxi + '.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct4ct-'));
  fs.writeFileSync(path.join(dir, 'bundle.local.js'), out);
  fs.writeFileSync(path.join(dir, 'index.html'), html.replace(/bundle\.b\d+\.js/, 'bundle.local.js'));
  const srv = await new Promise((r) => { const s = http.createServer((q, res) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(dir, p), (e, bb) => { if (e) { res.writeHead(404); return res.end('x'); } res.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(bb); }); }); s.listen(0, '127.0.0.1', () => r(s)); });
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 320, height: 240 });
  page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 140)));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/index.html?k=' + KEY + '&v=ct', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 90; i++) { await sleep(500); if (await page.evaluate(() => !!(window.__ct4 && window.__ct4.__st)).catch(() => false)) break; }
  await page.evaluate(() => { try { window.__ct4.pad && window.__ct4.pad(!0); } catch (e) {} });
  await sleep(1500);
  await page.evaluate(() => window.__ct4.__tp(500, -60, 0, 0));
  await sleep(800);
  console.log('build', build, '· real physics · continuous throttle + full lock');
  await page.keyboard.down('KeyW');
  await page.keyboard.down('KeyD');
  const t0 = Date.now();
  let maxTilt = 0, maxSlip = 0, vmax = 0, flipped = false;
  const bands = { 30: 0, 50: 0, 80: 0 };
  const bandHit = { 30: false, 50: false, 80: false };
  const trace = [];
  while (Date.now() - t0 < SECS * 1000) {
    const s = await page.evaluate(() => {
      const st = window.__ct4.__st();
      const pos = window.__ct4.vehicle.pos();
      return { q: st, v: window.__ct4.vehicle.speed(), h: window.__ct4.vehicle.heading(), x: pos[0], z: pos[2] };
    });
    const tilt = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * (s.q.qx * s.q.qx + s.q.qz * s.q.qz)))) * DEG;
    const sp = Math.hypot(s.q.vx, s.q.vz);
    let slip = 0;
    if (sp > 1.5) { slip = Math.acos(Math.max(-1, Math.min(1, (s.q.vx * Math.sin(s.h) + s.q.vz * Math.cos(s.h)) / sp))) * DEG; if (slip > 90) slip = 180 - slip; }
    maxTilt = Math.max(maxTilt, tilt); maxSlip = Math.max(maxSlip, slip); vmax = Math.max(vmax, s.v);
    if (tilt > 90) flipped = true;
    for (const k of [30, 50, 80]) { if (Math.abs(s.v - k) <= 3) { bands[k] = Math.max(bands[k], tilt); bandHit[k] = true; } }
    trace.push([+s.v.toFixed(0), +tilt.toFixed(1), +s.x.toFixed(0), +s.z.toFixed(0)]);
    await sleep(150);
  }
  await page.keyboard.up('KeyD');
  await page.keyboard.up('KeyW');
  console.log('max speed', vmax.toFixed(1), 'km/h · max tilt', maxTilt.toFixed(1), 'deg · max slip', maxSlip.toFixed(1), 'deg' + (flipped ? ' · FLIPPED' : ''));
  console.log('max tilt in the 30/50/80 bands:', JSON.stringify(bands), 'reached:', JSON.stringify(bandHit));
  console.log('trace [kmh, tilt, x, z] tail:', JSON.stringify(trace.slice(-8)));
  await browser.close(); srv.close();
})().catch((e) => { console.error('ERR', e); process.exit(1); });
