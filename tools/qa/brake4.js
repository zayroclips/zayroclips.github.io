#!/usr/bin/env node
// qa4/brake4.js — Cairo Taxi 4.0 braking check measured in SIMULATION time.
//
// The normal round drives with wall-clock windows; under the software renderer the page
// renders at ~2 fps and the game advances at most 0.05 s of sim per frame, so a 3.5 s
// wall-clock brake only buys ~1.5 s of game time and the car cannot reach a stop from
// highway speed. This script uses a local test copy of the live bundle with the dt cap
// lifted, so sim time tracks real time, and reports distance/time to a full stop.
//
// Usage: node qa4/brake4.js [--kmh 60] [--expect-build b45]

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const https = require('https');
const puppeteer = require('puppeteer-core');

const ARG = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const GAME = ARG('url', 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/');
const KEY = ARG('key', 'k4dc15ee044f1e43091abf0d9d0102a2e');
const EXPECT = ARG('expect-build', null);
const KMH = Number(ARG('kmh', 60));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function get(url) {
  return new Promise((res, rej) => {
    https.get(url, (r) => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) return res(get(new URL(r.headers.location, url).href));
      if (r.statusCode !== 200) return rej(new Error('HTTP ' + r.statusCode));
      const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(Buffer.concat(c)));
    }).on('error', rej);
  });
}
function patchBundle(js) {
  const m = js.match(/__ct4=\{build:"(b\d+)",engine:([\w$]+),scene:([\w$]+),vehicle:\{pos:\(\)=>\{let \w+=([\w$]+)\.body\.translation\(\)/);
  if (!m) throw new Error('cannot locate __ct4');
  const [, build, engine, , taxi] = m;
  const w = js.match(new RegExp(taxi + '\\.update\\(([\\w$]+),([\\w$]+)\\),([\\w$]+)\\.step\\(\\)'));
  if (!w) throw new Error('cannot locate world.step');
  const world = w[3];
  let out = js.replace(new RegExp('Math\\.min\\(\\.05,' + engine + '\\.getDeltaTime\\(\\)/1e3\\)'), 'Math.min(.5,' + engine + '.getDeltaTime()/1e3)');
  out = out.replace(/for\(;([\w$]+)>=([\w$]+)&&([\w$]+)<4;\)/, 'for(;$1>=$2&&$3<40;)');
  out = out.replace('__ct4={build:"' + build + '"',
    '__ct4={build:"' + build + '",__world:' + world +
    ',__st:()=>{const r=' + taxi + '.body.rotation(),v=' + taxi + '.body.linvel();return{qx:r.x,qy:r.y,qz:r.z,qw:r.w,vx:v.x,vy:v.y,vz:v.z}}' +
    ',__tp:(x,z,yaw,v)=>{try{' + taxi + '.body.setTranslation({x:x,y:1.2,z:z},true);' +
    taxi + '.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);' +
    taxi + '.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);' +
    taxi + '.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
  if (out.indexOf('__tp') < 0) throw new Error('hook failed');
  return { js: out, build };
}
function serve(dir) {
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript' };
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
    fs.readFile(path.join(dir, p), (e, b) => {
      if (e) { r.writeHead(404); return r.end('x'); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(b);
    });
  });
  return new Promise((res) => srv.listen(0, '127.0.0.1', () => res(srv)));
}

(async () => {
  const html = (await get(GAME + (GAME.includes('?') ? '&' : '?') + 'k=' + KEY + '&v=brake')).toString('utf8');
  const bn = (html.match(/bundle\.b\d+\.js/) || [])[0];
  if (!bn) throw new Error('no bundle in index.html');
  const raw = (await get(GAME.replace(/[^/]*$/, '') + bn)).toString('utf8');
  const p = patchBundle(raw);
  console.log('live', bn, '· build', p.build);
  if (EXPECT && p.build !== EXPECT) { console.log('FAIL · التاج', p.build, '≠', EXPECT); process.exit(1); }

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct4brake-'));
  fs.writeFileSync(path.join(dir, 'bundle.local.js'), p.js);
  fs.writeFileSync(path.join(dir, 'index.html'), html.replace(/bundle\.b\d+\.js/, 'bundle.local.js'));
  const srv = await serve(dir);
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 360, height: 240 });
  page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 120)));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/index.html?k=' + KEY + '&v=brake', { waitUntil: 'domcontentloaded' });
  let ok = false;
  for (let i = 0; i < 90; i++) { await sleep(500); ok = await page.evaluate(() => !!(window.__ct4 && window.__ct4.__st)).catch(() => false); if (ok) break; }
  if (!ok) { console.log('FAIL · الصفحة ما جهزتش'); process.exit(1); }

  await page.evaluate((v) => window.__ct4.__tp(240, 0, 0, v), KMH / 3.6);
  await sleep(300);
  const t0 = Date.now();
  await page.keyboard.down('KeyS');
  let last = null; const pts = [];
  while (Date.now() - t0 < 12000) {
    const s = await page.evaluate(() => ({ p: window.__ct4.vehicle.pos(), v: window.__ct4.vehicle.speed() }));
    pts.push({ t: (Date.now() - t0) / 1000, x: s.p[0], z: s.p[2], kmh: s.v });
    last = s;
    if (s.v <= 2.5) break;
    await sleep(100);
  }
  await page.keyboard.up('KeyS');
  const start = pts[0];
  const stopPt = pts[pts.length - 1];
  const dist = Math.hypot(stopPt.x - start.x, stopPt.z - start.z);
  const stopped = stopPt.kmh <= 2.5;
  // average deceleration over the stop
  const v0 = start.kmh / 3.6, dt = stopPt.t - start.t;
  const decel = dt > 0 ? (v0 - stopPt.kmh / 3.6) / dt : 0;
  console.log(
    (stopped ? 'PASS' : 'FAIL') + ' · فرملة من ' + start.kmh.toFixed(1) + ' كم/س: ' +
    (stopped ? 'وقفت بعد ' + dist.toFixed(1) + ' م في ' + dt.toFixed(2) + ' ث' : 'ما وقفتش — ' + stopPt.kmh.toFixed(1) + ' كم/س بعد ' + dt.toFixed(2) + ' ث و' + dist.toFixed(1) + ' م') +
    ' · تباطؤ ' + decel.toFixed(2) + ' م/ث²'
  );
  await browser.close(); srv.close();
  process.exit(stopped ? 0 : 1);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
