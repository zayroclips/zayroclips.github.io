const {bundleName,readBuild,normalizeBuild,localIndex,physicsAnchors}=require('./build-source');
// turn80.js — steady-state full-lock circle, DETERMINISTIC: drives the game loop with
// __qa.step(1, 16.7) (fixed 16.7 ms frames, exactly like the build's own tests) and noRender,
// so the result does not depend on the ~2 fps SwiftShader frame rate.
// Input is held continuously through the game's own input state (Ji.keys): throttle + full lock.
// Prints raw samples: speed, steer input, steer angle, yaw rate, lean, position.
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), https = require('https');
const puppeteer = require('puppeteer-core');
const DEG = 180 / Math.PI;
const EXPECT = process.argv[2] || null;
const SPEED = Number(process.argv[3] || 80);
const STEPS = Number(process.argv[4] || 240);
const MODE = process.argv[5] || 'full';   // full = throttle always on | hold = throttle only while below target | half = half lock
const START = process.argv[6] || 'teleport';   // teleport = set speed directly | drive = accelerate with throttle first   // 240 x 16.7ms = 4.0 s of simulated time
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
  console.log('input object:', inp);
  const out = normalizeBuild(js).replace('__ct4={build:"' + build + '"', '__ct4={build:"' + build +
    '",__st:()=>{const r=' + taxi + '.body.rotation(),v=' + taxi + '.body.linvel(),a=' + taxi + '.body.angvel();return{qx:r.x,qy:r.y,qz:r.z,qw:r.w,vx:v.x,vy:v.y,vz:v.z,wy:a.y,steer:' + taxi + '.steerAngle||0}}' +
    ',__tp:(x,z,yaw,v)=>{try{' + taxi + '.body.setTranslation({x:x,y:1.2,z:z},true);' +
    taxi + '.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);' +
    taxi + '.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);' +
    taxi + '.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}' +
    ',__in:(o)=>{'+inp+'.keys=Object.assign(Object.create(null),o||{});return{throttle:'+inp+'.throttle,steer:'+inp+'.steer}}'+
    ',__ink:()=>({throttle:'+inp+'.throttle,steer:'+inp+'.steer,keys:Object.keys('+inp+'.keys).filter(k=>'+inp+'.keys[k]).join("+")})');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct4t80-'));
  fs.writeFileSync(path.join(dir, 'bundle.local.js'), out);
  fs.writeFileSync(path.join(dir, 'index.html'), localIndex(html,'bundle.local.js'));
  const srv = await new Promise((r) => { const s = http.createServer((q, res) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(dir, p), (e, bb) => { if (e) { res.writeHead(404); return res.end('x'); } res.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(bb); }); }); s.listen(0, '127.0.0.1', () => r(s)); });
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 480, height: 320 });
  page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 140)));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/index.html?k=' + KEY + '&v=ct&padtest', { waitUntil: 'domcontentloaded' });
  let ok = false;
  for (let i = 0; i < 90; i++) { await new Promise((r) => setTimeout(r, 500)); ok = await page.evaluate(() => !!(window.__ct4 && window.__ct4.__st && window.__qa && window.__qa.step)).catch(() => false); if (ok) break; }
  if (!ok) { console.log('FAIL · __qa.step مش متاح'); await browser.close(); srv.close(); process.exit(1); }
  await page.evaluate(() => { window.__ct4.pad(!0); window.__qa.noRender(!0); });
  await new Promise((r) => setTimeout(r, 800));
  let vEntry = null;
  if (START === 'drive') {
    vEntry = await page.evaluate((tgt) => {
      window.__ct4.__tp(500, -230, 0, 0);
      window.__ct4.__in({ up: true });
      let v = 0;
      for (let i = 0; i < 1500; i++) { window.__qa.step(1, 16.7); v = window.__ct4.vehicle.speed(); if (v >= tgt) break; }
      return +v.toFixed(1);
    }, SPEED);
  } else {
    await page.evaluate((v) => window.__ct4.__tp(500, -175, 0, v / 3.6), SPEED);
  }
  await page.evaluate(() => window.__ct4.__in({ up: true, right: true }));
  const rows = await page.evaluate((n, MODE_HOLD, TARGET) => {
    const o = []; let t = 0;
    for (let i = 0; i < n; i++) {
      if (MODE_HOLD === 'half') { const v = window.__ct4.vehicle.speed(); window.__ct4.__in({ up: v < TARGET, right: (i % 2 === 0) }); }
      else if (MODE_HOLD) { const v = window.__ct4.vehicle.speed(); window.__ct4.__in({ up: v < TARGET, right: true }); }
      window.__qa.step(1, 16.7); t += 0.0167;
      if (i % 10 === 9) {
        const s = window.__ct4.__st(); const p = window.__ct4.vehicle.pos();
        const up = 1 + 2 * (s.qx * s.qx + s.qz * s.qz) - 2 * (s.qx * s.qx + s.qz * s.qz); // placeholder, real up below
        o.push({ t: +t.toFixed(2), kmh: +window.__ct4.vehicle.speed().toFixed(1), pitch: +(Math.asin(Math.max(-1,Math.min(1,2*(s.qy*s.qz - s.qw*s.qx))))*180/Math.PI).toFixed(2), steerIn: window.__ct4.__ink().steer, keys: window.__ct4.__ink().keys, steerAng: +s.steer.toFixed(3), yawRate: +s.wy.toFixed(2), x: +p[0].toFixed(2), z: +p[2].toFixed(2), q: [s.qx, s.qy, s.qz, s.qw] });
      }
    }
    return o;
  }, STEPS, MODE === 'hold' ? true : (MODE === 'half' ? 'half' : false), SPEED);
  const leanOf = (q) => { const [x, y, z, w] = q; const tx = -2 * z, tz = 2 * x; const ux = w * tx + (y * tz - 0); const uy = 1 + w * 0 + (z * tx - x * tz); const uz = w * tz + (x * 0 - y * tx); return Math.abs(Math.acos(Math.max(-1, Math.min(1, uy / Math.hypot(ux, uy, uz))))) * DEG; };
  const withLean = rows.map((r) => ({ t: r.t, kmh: r.kmh, pitch: r.pitch, steerIn: r.steerIn, steerAng: r.steerAng, yawRate: r.yawRate, lean: +leanOf(r.q).toFixed(2), x: r.x, z: r.z }));
  const v = withLean.filter((r) => r.t >= 1.0);
  const vAvg = v.reduce((a, r) => a + r.kmh, 0) / v.length;
  const wAvg = v.reduce((a, r) => a + Math.abs(r.yawRate), 0) / v.length;
  const rVw = vAvg / 3.6 / wAvg;
  // circle fit on the settled half
  const pts = v.slice(Math.floor(v.length / 2)).map((r) => [r.x, r.z]);
  const n = pts.length; let Sx = 0, Sy = 0, Sxx = 0, Syy = 0, Sxy = 0, Sxz = 0, Syz = 0, Sz = 0;
  for (const [x, y] of pts) { const z = x * x + y * y; Sx += x; Sy += y; Sxx += x * x; Syy += y * y; Sxy += x * y; Sxz += x * z; Syz += y * z; Sz += z; }
  const A = [[Sxx, Sxy, Sx], [Sxy, Syy, Sy], [Sx, Sy, n]], b = [-Sxz, -Syz, -Sz];
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D0 = det(A); const rep = (i, vv) => A.map((row, k) => row.map((x, j) => (j === i ? vv[k] : x)));
  const D = det(rep(0, b)) / D0, E = det(rep(1, b)) / D0, F = det(rep(2, b)) / D0;
  const cx = -D / 2, cy = -E / 2, rFit = Math.sqrt(cx * cx + cy * cy - F);
  const thirds = [];
  for (let k = 0; k < 3; k++) {
    const seg = withLean.filter((r) => r.t > 0.5).filter((r, i, arr) => i >= Math.floor(arr.length * k / 3) && i < Math.floor(arr.length * (k + 1) / 3));
    const vv = seg.reduce((a, r) => a + r.kmh, 0) / (seg.length || 1);
    const ww = seg.reduce((a, r) => a + Math.abs(r.yawRate), 0) / (seg.length || 1);
    thirds.push({ from: seg.length ? seg[0].t : null, to: seg.length ? seg[seg.length - 1].t : null, vAvg: +vv.toFixed(1), radius_vw: ww > 0.05 ? +(vv / 3.6 / ww).toFixed(2) : null });
  }
  console.log(JSON.stringify({ build, md5, mode: MODE, start: START, vEntry, speed: SPEED, thirds, steps: STEPS, simSeconds: +(STEPS * 0.0167).toFixed(2), vAvg: +vAvg.toFixed(1), yawRateAvg: +wAvg.toFixed(2), radius_vw: +rVw.toFixed(2), radius_fit: +rFit.toFixed(2), maxLean: Math.max(...v.map((r) => r.lean)), samples: withLean }, null, 0));
  await browser.close(); srv.close();
})().catch((e) => { console.error('ERR', e); process.exit(1); });
