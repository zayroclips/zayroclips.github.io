#!/usr/bin/env node
// qa4/probe.js — quick state probe on the live build: teleport, sample body state, screenshot.
// Usage: node qa4/probe.js [--expect-build b46] [--kmh 30] [--turn 1] [--shot /downloads/probe.png]
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), https = require('https');
const puppeteer = require('puppeteer-core');
const ARG = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = ARG('expect-build', null);
const KMH = Number(ARG('kmh', 30));
const TURN = ARG('turn', '1') !== '0';
const SHOT = ARG('shot', '/downloads/qa4-probe.png');
const PX = Number(ARG('x', 340)), PZ = Number(ARG('z', 0));
const YAW = Number(ARG('yaw', 0));
const GAS = ARG('gas', '0') === '1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = (u) => new Promise((res, rej) => https.get(u, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(Buffer.concat(c).toString())); }).on('error', rej));
function patch(js) {
  const m = js.match(/__ct4=\{build:"(b\d+)",engine:([\w$]+),scene:([\w$]+),vehicle:\{pos:\(\)=>\{let \w+=([\w$]+)\.body\.translation\(\)/);
  const [, build, engine, , taxi] = m;
  const w = js.match(new RegExp(taxi + '\\.update\\(([\\w$]+),([\\w$]+)\\),([\\w$]+)\\.step\\(\\)'));
  let out = js.replace(new RegExp('Math\\.min\\(\\.05,' + engine + '\\.getDeltaTime\\(\\)/1e3\\)'), 'Math.min(.5,' + engine + '.getDeltaTime()/1e3)');
  out = out.replace(/for\(;([\w$]+)>=([\w$]+)&&([\w$]+)<4;\)/, 'for(;$1>=$2&&$3<40;)');
  out = out.replace('__ct4={build:"' + build + '"', '__ct4={build:"' + build + '",__world:' + w[3] +
    ',__st:()=>{const r=' + taxi + '.body.rotation(),v=' + taxi + '.body.linvel();return{qx:r.x,qy:r.y,qz:r.z,qw:r.w,vx:v.x,vy:v.y,vz:v.z}}' +
    ',__tp:(x,z,yaw,v)=>{try{' + taxi + '.body.setTranslation({x:x,y:1.2,z:z},true);' +
    taxi + '.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);' +
    taxi + '.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);' +
    taxi + '.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
  return { js: out, build };
}
function serve(dir) {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(dir, p), (e, b) => { if (e) { r.writeHead(404); return r.end('x'); } r.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); r.end(b); }); });
  return new Promise((res) => srv.listen(0, '127.0.0.1', () => res(srv)));
}
const upY = (q) => { const { qx: x, qy: y, qz: z, qw: w } = q; const tx = -2 * z, ty = 0, tz = 2 * x; const ux = w * tx + (y * tz - z * ty); const uy = 1 + w * ty + (z * tx - x * tz); const uz = w * tz + (x * ty - y * tx); return uy / Math.hypot(ux, uy, uz); };
const tilt = (q) => Math.abs(Math.acos(Math.max(-1, Math.min(1, upY(q))))) * 180 / Math.PI;

(async () => {
  const html = await get(GAME + '?k=' + KEY + '&v=probe');
  const bn = (html.match(/bundle\.b\d+\.js/) || [])[0];
  const p = patch(await get(GAME + bn));
  console.log('build', p.build, bn);
  if (EXPECT && p.build !== EXPECT) { console.log('FAIL tag', p.build); process.exit(1); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct4probe-'));
  fs.writeFileSync(path.join(dir, 'bundle.local.js'), p.js);
  fs.writeFileSync(path.join(dir, 'index.html'), html.replace(/bundle\.b\d+\.js/, 'bundle.local.js'));
  const srv = await serve(dir);
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 200)));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/index.html?k=' + KEY + '&v=probe', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 90; i++) { await sleep(500); if (await page.evaluate(() => !!(window.__ct4 && window.__ct4.__st)).catch(() => false)) break; }
  console.log('ready');
  const tpRes = await page.evaluate((v, X, Z, Y) => { const r = window.__ct4.__tp(X, Z, Y, v); return { r: String(r), pos: window.__ct4.vehicle.pos(), hasBody: !!(window.__ct4 && window.__ct4.__world) }; }, KMH / 3.6, PX, PZ, YAW);
  console.log('tp result', JSON.stringify(tpRes));
  await sleep(400);
  if (GAS) await page.keyboard.down('KeyW');
  if (TURN) await page.keyboard.down('KeyD');
  for (let i = 0; i < 16; i++) {
    const s = await page.evaluate(() => { const st = window.__ct4.__st(); return { p: window.__ct4.vehicle.pos(), v: window.__ct4.vehicle.speed(), st }; });
    const ri = await page.evaluate(() => (window.__ct4 && window.__ct4.rescueInfo) ? window.__ct4.rescueInfo() : null).catch(() => null);
    console.log('t+' + (i * 0.5).toFixed(1) + 's', 'x', s.p[0].toFixed(1), 'y', s.p[1].toFixed(2), 'z', s.p[2].toFixed(1), 'kmh', s.v.toFixed(1), 'tilt', tilt(s.st).toFixed(1) + '°', 'rescue', JSON.stringify(ri));
    await sleep(300);
  }
  if (TURN) await page.keyboard.up('KeyD');
  if (GAS) await page.keyboard.up('KeyW');
  await page.screenshot({ path: SHOT });
  console.log('shot', SHOT);
  await browser.close(); srv.close();
})().catch((e) => { console.error('ERR', e); process.exit(1); });
