const {bundleName,readBuild,normalizeBuild,localIndex,physicsAnchors}=require('./build-source');
// brakeb.js — braking distance/time from a given speed, DETERMINISTIC (__qa.step 16.7ms + noRender).
// Teleports on the flat pad at the target speed, holds the brake (keys.down) and steps until stopped.
// Reports: distance (m), time (s), mean deceleration (g), and the speed curve every ~0.25 s.
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), https = require('https');
const puppeteer = require('puppeteer-core');
const EXPECT = process.argv[2] || null;
const SPEED = Number(process.argv[3] || 75);
const MAXSTEPS = Number(process.argv[4] || 600);
const SETTLE = Number(process.argv[5] || 18);   // 18 x 16.7ms = 0.3 s of coasting before the brake
const DRIVE = process.argv[6] === 'drive';       // accelerate with throttle to the target, then brake
const get = (u) => new Promise((res, rej) => https.get(u, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(Buffer.concat(c).toString())); }).on('error', rej));
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
(async () => {
  const html = await get(GAME + '?k=' + KEY + '&v=ct&qa=1');
  const bn = bundleName(html,true);
  const js = await get(GAME + bn);
  const build = readBuild(js);
  const md5 = require('crypto').createHash('md5').update(js).digest('hex');
  if (EXPECT && build !== EXPECT) { console.log('FAIL tag', build, '!=', EXPECT, 'md5', md5); process.exit(1); }
  const taxi = physicsAnchors(js).taxi;
  const inp = (js.match(/([\w$]+)=\{throttle:0,brake:0,steer:0/) || [])[1];
  if (!inp) { console.log('FAIL - input object not found'); process.exit(1); }
  const out = normalizeBuild(js).replace('__ct4={build:"' + build + '"', '__ct4={build:"' + build +
    '",__tp:(x,z,yaw,v)=>{try{' + taxi + '.body.setTranslation({x:x,y:1.2,z:z},true);' +
    taxi + '.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);' +
    taxi + '.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);' +
    taxi + '.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}' +
    ',__q:()=>{const r=' + taxi + '.body.rotation(),m=' + taxi + '.root.rotationQuaternion;return{qx:r.x,qy:r.y,qz:r.z,qw:r.w,mx:m?m.x:0,my:m?m.y:0,mz:m?m.z:0,mw:m?m.w:1}}' +
    ',__in:(o)=>{' + inp + '.keys=Object.assign(Object.create(null),o||{});return{throttle:' + inp + '.throttle,brake:' + inp + '.brake}}');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct4bk-'));
  fs.writeFileSync(path.join(dir, 'bundle.local.js'), out);
  fs.writeFileSync(path.join(dir, 'index.html'), localIndex(html,'bundle.local.js'));
  const srv = await new Promise((r) => { const s = http.createServer((q, res) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(dir, p), (e, bb) => { if (e) { res.writeHead(404); return res.end('x'); } res.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(bb); }); }); s.listen(0, '127.0.0.1', () => r(s)); });
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 480, height: 320 });
  page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 140)));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/index.html?k=' + KEY + '&v=ct&padtest', { waitUntil: 'domcontentloaded' });
  let ok = false;
  for (let i = 0; i < 90; i++) { await new Promise((r) => setTimeout(r, 500)); ok = await page.evaluate(() => !!(window.__ct4 && window.__ct4.__in && window.__qa && window.__qa.step)).catch(() => false); if (ok) break; }
  if (!ok) { console.log('FAIL - __qa.step not available'); await browser.close(); srv.close(); process.exit(1); }
  await page.evaluate(() => { window.__ct4.pad(!0); window.__qa.noRender(!0); });
  await new Promise((r) => setTimeout(r, 800));
  await page.evaluate((v) => window.__ct4.__tp(500, -175, 0, v / 3.6), SPEED);
  // settle: coast with no input so the wheels reach the state of a car already rolling at this speed
  // (a raw teleport leaves the wheels spinning at 0 and fakes a hard initial stop).
  let settle = await page.evaluate((n) => { for (let i = 0; i < n; i++) window.__qa.step(1, 16.7); return window.__ct4.vehicle.speed(); }, SETTLE);
  if (DRIVE) {
    settle = await page.evaluate((tgt) => {
      window.__ct4.__tp(500, -200, 0, 0);
      window.__ct4.__in({ up: true });
      let v = 0;
      for (let i = 0; i < 1200; i++) { window.__qa.step(1, 16.7); v = window.__ct4.vehicle.speed(); if (v >= tgt) break; }
      window.__ct4.__in({});
      return v;
    }, SPEED);
  }
  await page.evaluate(() => window.__ct4.__in({ down: true }));
  const res = await page.evaluate((n) => {
    let dist = 0, t = 0, prev = null, p0 = null; const curve = []; let stopStep = -1, maxPitch = 0, maxMesh = 0;
    for (let i = 0; i < n; i++) {
      window.__qa.step(1, 16.7); t += 0.0167;
      const p = window.__ct4.vehicle.pos(); const v = window.__ct4.vehicle.speed();
      const px = Array.isArray(p) ? p[0] : p.x, pz = Array.isArray(p) ? p[2] : p.z;
      if (p0 === null) p0 = [px, pz];
      dist = Math.hypot(px - p0[0], pz - p0[1]);
      const q = window.__ct4.__q();
      const cl = (x) => Math.max(-1, Math.min(1, x));
      const pitch = Math.asin(cl(2 * (q.qy * q.qz - q.qw * q.qx))) * 180 / Math.PI;
      const meshPitch = Math.asin(cl(2 * (q.my * q.mz - q.mw * q.mx))) * 180 / Math.PI;
      if (Math.abs(pitch) > Math.abs(maxPitch)) maxPitch = pitch;
      if (Math.abs(meshPitch) > Math.abs(maxMesh)) maxMesh = meshPitch;
      if (i % 15 === 14) curve.push([+t.toFixed(2), +v.toFixed(1), +pitch.toFixed(2), +meshPitch.toFixed(2)]);
      if (stopStep < 0 && Math.abs(v) < 0.5) { stopStep = i; if (t > 0.5) break; }
    }
    return { dist: +dist.toFixed(2), t: +t.toFixed(2), curve, maxPitch: +maxPitch.toFixed(2), maxMeshPitch: +maxMesh.toFixed(2), stopped: stopStep >= 0 };
  }, MAXSTEPS);
  await page.evaluate(() => window.__ct4.__in({}));
  const v0 = (settle && isFinite(settle) ? settle : SPEED) / 3.6;
  const g = res.t > 0 ? (v0 / res.t) / 9.81 : null;
  const gDist = res.dist > 0.1 ? (v0 * v0 / (2 * res.dist)) / 9.81 : null;
  console.log(JSON.stringify({ build, md5, fromKmh: SPEED, speedAtBrake: +settle.toFixed(1), settleSteps: SETTLE, dist: res.dist, seconds: res.t, decel_g_fromTime: g ? +g.toFixed(2) : null, decel_g_fromDist: gDist ? +gDist.toFixed(2) : null, maxPitch: res.maxPitch, maxMeshPitch: res.maxMeshPitch, stopped: res.stopped, curve: res.curve }));
  await browser.close(); srv.close();
})().catch((e) => { console.error('ERR', e); process.exit(1); });
