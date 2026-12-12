#!/usr/bin/env node

// WARNING: this test lifts the frame dt cap (0.05 -> 0.5) so the simulation keeps real time
// under the software renderer. That changes the controller's step (0.5 s instead of 0.0167 s),
// so the numbers are valid for radius/slip but NOT for stability or rollover verdicts. Any test
// that lifts the dt cap must not be used to judge a flip. Use qa4/reverse.js for stability.
// qa4/turn4.js — Cairo Taxi 4.0 turning radius + stability test.
//
// What it does, in one command:
//   1. downloads the live index.html + bundle from the deployed page,
//   2. makes a local test copy of the bundle that adds a teleport hook (same Rapier setters
//      taxi.reset() uses), a raw-body-state hook, and lifts the frame-rate cap on the fixed
//      physics steps (1/60 steps and their order are unchanged — this only stops the software
//      renderer's low fps from slowing the sim down),
//   3. drives a full-lock circle at a held 30 / 50 / 80 km/h on open flat ground,
//   4. fits a circle to the path and reports radius, body tilt and slip angle.
//
// Thresholds (owner's call, do not relax): radius <= 6 m @30, <= 12 m @50, <= 22 m @80.
// Stability at 80: max tilt <= 25 deg, max slip <= 15 deg, else FAIL even if the radius is fine.
//
// Usage: node qa4/turn4.js [--url <game url>] [--expect-build b44] [--only 80]
// Exit code 0 when every measured check passes.

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const https = require('https');
const puppeteer = require('puppeteer-core');

const ARG = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const GAME = ARG('url', 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/');
const EXPECT = ARG('expect-build', null);
const LIVE_DT = ARG('live-dt', '1') !== '0';
const ONLY = ARG('only', null);
const CHROME = ARG('chrome', '/usr/bin/google-chrome');
const KEY = ARG('key', 'k4dc15ee044f1e43091abf0d9d0102a2e');

const TARGETS = [
  { kmh: 30, maxR: 6 },
  { kmh: 50, maxR: 12 },
  { kmh: 80, maxR: 22, maxTilt: 25, maxSlip: 15 }
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function get(url) {
  return new Promise((res, rej) => {
    https.get(url, (r) => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) return res(get(new URL(r.headers.location, url).href));
      if (r.statusCode !== 200) return rej(new Error('HTTP ' + r.statusCode + ' ' + url));
      const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(Buffer.concat(c)));
    }).on('error', rej);
  });
}

// --- build the patched local copy -------------------------------------------------
function patchBundle(js) {
  const b = js.match(/__ct4=\{build:"(b\d+)"/);
  if (!b) throw new Error('cannot locate __ct4 build tag');
  const build = b[1];
  const e = js.match(/Math\.min\(\.05,([\w$]+)\.getDeltaTime\(\)\/1e3\)/);
  if (!e) throw new Error('cannot locate the frame delta cap');
  const engine = e[1];
  const w = js.match(/([\w$]+)\.update\(([\w$]+),([\w$]+)\),([\w$]+)\.step\(\)/);
  if (!w) throw new Error('cannot locate world.step in the bundle');
  const taxi = w[1], world = w[4];

  let out = js;
  if (!LIVE_DT) {
    out = out.replace(new RegExp('Math\\.min\\(\\.05,' + engine + '\\.getDeltaTime\\(\\)/1e3\\)'), 'Math.min(.5,' + engine + '.getDeltaTime()/1e3)');
    out = out.replace(/for\(;([\w$]+)>=([\w$]+)&&([\w$]+)<4;\)/, 'for(;$1>=$2&&$3<40;)');
  }
  const hook = '__ct4={build:"' + build + '",__world:' + world +
    ',__st:()=>{const r=' + taxi + '.body.rotation(),v=' + taxi + '.body.linvel();return{qx:r.x,qy:r.y,qz:r.z,qw:r.w,vx:v.x,vy:v.y,vz:v.z}}' +
    ',__tp:(x,z,yaw,v)=>{try{' + taxi + '.body.setTranslation({x:x,y:1.2,z:z},true);' +
    taxi + '.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);' +
    taxi + '.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);' +
    taxi + '.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}';
  out = out.replace('__ct4={build:"' + build + '"', hook);
  if (out.indexOf('__tp') < 0) throw new Error('teleport hook not applied');
  if (ARG('kill-rescue', '0') === '1') {
    let autoCalls = 0;
    out = out.replace(/([A-Za-z_$][\w$]*)\("auto"\)/g, (m0, id) => { if (id === 'has') return m0; autoCalls++; return '0'; });
    console.log('auto-rescue calls disabled in the test copy:', autoCalls);
  }
  return { js: out, build, bundleName: 'bundle.' + build + '.js' };
}

function serve(dir) {
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
    fs.readFile(path.join(dir, p), (e, b) => {
      if (e) { r.writeHead(404); return r.end('x'); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(b);
    });
  });
  return new Promise((res) => srv.listen(0, '127.0.0.1', () => res(srv)));
}

// --- maths ------------------------------------------------------------------------
function fitRadius(pts) {
  const n = pts.length; if (n < 6) return null;
  let Sx = 0, Sy = 0, Sxx = 0, Syy = 0, Sxy = 0, Sxz = 0, Syz = 0, Sz = 0;
  for (const [x, y] of pts) { const z = x * x + y * y; Sx += x; Sy += y; Sxx += x * x; Syy += y * y; Sxy += x * y; Sxz += x * z; Syz += y * z; Sz += z; }
  const A = [[Sxx, Sxy, Sx], [Sxy, Syy, Sy], [Sx, Sy, n]], b = [-Sxz, -Syz, -Sz];
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D0 = det(A); if (Math.abs(D0) < 1e-9) return null;
  const rep = (i, v) => A.map((row, k) => row.map((x, j) => (j === i ? v[k] : x)));
  const D = det(rep(0, b)) / D0, E = det(rep(1, b)) / D0, F = det(rep(2, b)) / D0;
  const cx = -D / 2, cy = -E / 2, r = Math.sqrt(cx * cx + cy * cy - F);
  let maxErr = 0; for (const [x, y] of pts) maxErr = Math.max(maxErr, Math.abs(Math.hypot(x - cx, y - cy) - r));
  return { r: +r.toFixed(2), maxErr: +maxErr.toFixed(2) };
}

function upY(q) {                       // y component of the body's local up vector
  const { qx: x, qy: y, qz: z, qw: w } = q;
  const tx = -2 * z, ty = 0, tz = 2 * x;
  const ux = w * tx + (y * tz - z * ty);
  const uy = 1 + w * ty + (z * tx - x * tz);
  const uz = w * tz + (x * ty - y * tx);
  return uy / Math.hypot(ux, uy, uz);
}

// --- main -------------------------------------------------------------------------
(async () => {
  const html = (await get(GAME + (GAME.includes('?') ? '&' : '?') + 'k=' + KEY + '&v=turn')).toString('utf8');
  const bundleName = (html.match(/bundle\.b\d+\.js/) || [])[0];
  if (!bundleName) throw new Error('no bundle reference in index.html (gate up?)');
  const raw = (await get(GAME.replace(/[^/]*$/, '') + bundleName)).toString('utf8');
  const patched = patchBundle(raw);
  console.log('live bundle', bundleName, '· build', patched.build, '·', raw.length, 'bytes');

  if (EXPECT && patched.build !== EXPECT) {
    console.log('FAIL · التاج', patched.build, 'مش المتوقع', EXPECT);
    process.exit(1);
  }

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct4turn-'));
  fs.writeFileSync(path.join(dir, 'bundle.local.js'), patched.js);
  fs.writeFileSync(path.join(dir, 'index.html'), html.replace(/bundle\.b\d+\.js/, 'bundle.local.js'));

  const srv = await serve(dir);
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 360, height: 240 });
  page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 160)));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/index.html?k=' + KEY + '&v=turn', { waitUntil: 'domcontentloaded' });
  let ok = false;
  for (let i = 0; i < 90; i++) { await sleep(500); ok = await page.evaluate(() => !!(window.__ct4 && window.__ct4.__st)).catch(() => false); if (ok) break; }
  if (!ok) { console.log('FAIL · الصفحة ما جهزتش'); await browser.close(); srv.close(); process.exit(1); }

  // من b48 فيه أرض اختبار مستوية (flat test pad) بتظهر بـ__ct4.pad(!0) عند (500,-60).
  // بنقيس عليها. لو مش موجودة (بناء أقدم) بنرجع للميدان.
  const PAD = [500, -60];
  const hasPad = await page.evaluate(() => !!(window.__ct4 && window.__ct4.pad)).catch(() => false);
  if (hasPad) { await page.evaluate(() => { try { window.__ct4.pad(!0); } catch (e) {} }); await sleep(1200); }
  console.log('flat pad:', hasPad ? 'موجودة — القياس عليها' : 'مش موجودة — القياس في الميدان');
  const RUNZ = Number(ARG('startz', -175));
  const SPOTS = hasPad ? [[PAD[0], RUNZ], [PAD[0], RUNZ], [PAD[0], RUNZ]] : [[-105, -20], [-45, 20], [-105, 20]];
  let failed = 0, si = 0;
  for (const T of (ONLY ? TARGETS.filter((t) => t.kmh === Number(ONLY)) : TARGETS)) {
    const [sx, sz] = SPOTS[si % SPOTS.length]; si++;
    await page.evaluate((x, z) => window.__ct4.__tp(x, z, 0, 0), sx, sz);
    await sleep(700);
    await page.keyboard.down('KeyW');
    for (let i = 0; i < 400; i++) {
      const v = await page.evaluate(() => window.__ct4.vehicle.speed()).catch(() => 0);
      if (v >= T.kmh - 1) break;
      await sleep(120);
    }
    await page.keyboard.up('KeyW');
    await page.keyboard.down('KeyD');                   // full lock
    let thr = false; const pts = []; const t0 = Date.now();
    while (Date.now() - t0 < 45000 && pts.length < 60) {
      const s = await page.evaluate(() => ({ p: window.__ct4.vehicle.pos(), v: window.__ct4.vehicle.speed(), h: window.__ct4.vehicle.heading(), st: window.__ct4.__st() }));
      pts.push({ x: +s.p[0].toFixed(2), z: +s.p[2].toFixed(2), kmh: +s.v.toFixed(1), h: s.h, up: upY(s.st), vx: s.st.vx, vz: s.st.vz });
      if (s.v < T.kmh - 2 && !thr) { await page.keyboard.down('KeyW'); thr = true; }
      else if (s.v > T.kmh + 2 && thr) { await page.keyboard.up('KeyW'); thr = false; }
      await sleep(160);
    }
    if (thr) await page.keyboard.up('KeyW');
    await page.keyboard.up('KeyD');

    let jump = 0;
    for (let i = 1; i < pts.length; i++) jump = Math.max(jump, Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    const band = pts.filter((p) => Math.abs(p.kmh - T.kmh) <= 4);
    const use = (band.length >= 10 ? band : pts).slice(Math.floor((band.length >= 10 ? band.length : pts.length) * 0.3));
    const fit = fitRadius(use.map((p) => [p.x, p.z]));
    const tiltOf = (p) => Math.abs(Math.acos(Math.max(-1, Math.min(1, p.up)))) * 180 / Math.PI;
    const maxTilt = Math.max(...use.map(tiltOf)), maxTiltAll = Math.max(...pts.map(tiltOf));
    let maxSlip = 0;
    for (const p of pts) {
      const sp = Math.hypot(p.vx, p.vz); if (sp < 2) continue;
      const dot = (p.vx * Math.sin(p.h) + p.vz * Math.cos(p.h)) / sp;
      maxSlip = Math.max(maxSlip, Math.abs(Math.acos(Math.max(-1, Math.min(1, dot))) * 180 / Math.PI));
    }
    const avg = +(use.reduce((a, p) => a + p.kmh, 0) / use.length).toFixed(1);
    const radiusOk = fit && Math.abs(avg - T.kmh) <= 6 && fit.r <= T.maxR;
    const stableOk = T.maxTilt ? (maxTiltAll <= T.maxTilt && maxSlip <= T.maxSlip) : null;
    if (!radiusOk || stableOk === false) failed++;
    console.log(
      (radiusOk ? 'PASS' : 'FAIL') + ' · نصف القطر عند ' + T.kmh + ' كم/س: ' + (fit ? fit.r + ' م' : 'غير متحقق') + ' (الحد ' + T.maxR + ')' +
      ' · سرعة مقاسة ' + avg + ' · ميل ' + maxTilt + '° (أقصى الجولة ' + maxTiltAll + '°) · انزلاق ' + maxSlip.toFixed(1) + '°' +
      (stableOk === null ? '' : ' · الثبات: ' + (stableOk ? 'PASS' : 'FAIL') + ' (الحد ' + T.maxTilt + '°/' + T.maxSlip + '°)') +
      (jump > 5 ? ' · تحذير: قفزة ' + jump.toFixed(1) + 'م في المسار (rescue/حدود؟)' : '')
    );
  }
  await browser.close(); srv.close();
  console.log(failed ? 'النتيجة: ' + failed + ' فشل' : 'النتيجة: كله PASS');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
