// turnspd2.js — CLEAN throttle harness: input is driven through the game's own input state
// (Ji.keys) instead of synthetic key events, so throttle/steer are held continuously (no on/off
// oscillation from the ~2 fps SwiftShader frame rate). Real physics (dt cap 0.05).
// Flow: teleport upright on the flat pad -> accelerate straight to the target speed ->
// hold full lock (+ throttle) -> sample body tilt / slip / speed, detect a flip, screenshot it.
// Any test that lifts dt is NOT valid for a stability verdict; this one does not lift it.
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), https = require('https');
const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DEG = 180 / Math.PI;
const EXPECT = process.argv[2] || 'b58';
const TARGET = Number(process.argv[3] || 30);
const MODE = process.argv[4] || 'full';
const TURN_MS = Number(process.argv[5] || 30000);
const TAG = EXPECT + '_' + TARGET + '_' + MODE;
const get = (u) => new Promise((res, rej) => https.get(u, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(Buffer.concat(c).toString())); }).on('error', rej));
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
(async () => {
  const html = await get(GAME + '?k=' + KEY + '&v=ct');
  const bn = (html.match(/bundle\.b\d+\.js/) || [])[0];
  const js = await get(GAME + bn);
  const build = js.match(/__ct4=\{build:"(b\d+)"/)[1];
  const md5 = require('crypto').createHash('md5').update(js).digest('hex');
  if (build !== EXPECT) { console.log('FAIL tag', build, '!=', EXPECT, 'md5', md5); process.exit(1); }
  const taxi = js.match(/([\w$]+)\.update\(([\w$]+),([\w$]+)\),([\w$]+)\.step\(\)/)[1];
  const out = js.replace('__ct4={build:"' + build + '"', '__ct4={build:"' + build +
    '",__st:()=>{const r=' + taxi + '.body.rotation(),v=' + taxi + '.body.linvel();return{qx:r.x,qy:r.y,qz:r.z,qw:r.w,vx:v.x,vy:v.y,vz:v.z}}' +
    ',__tp:(x,z,yaw,v)=>{try{' + taxi + '.body.setTranslation({x:x,y:1.2,z:z},true);' +
    taxi + '.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);' +
    taxi + '.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);' +
    taxi + '.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}' +
    ',__in:(o)=>{Ji.keys=Object.assign(Object.create(null),o||{});return{throttle:Ji.throttle,steer:Ji.steer,brake:Ji.brake}}' +
    ',__inp:()=>({throttle:Ji.throttle,brake:Ji.brake,steer:Ji.steer})');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct4ts2-'));
  fs.writeFileSync(path.join(dir, 'bundle.local.js'), out);
  fs.writeFileSync(path.join(dir, 'index.html'), html.replace(/bundle\.b\d+\.js/, 'bundle.local.js'));
  const srv = await new Promise((r) => { const s = http.createServer((q, res) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(dir, p), (e, bb) => { if (e) { res.writeHead(404); return res.end('x'); } res.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(bb); }); }); s.listen(0, '127.0.0.1', () => r(s)); });
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 640, height: 400 });
  page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 140)));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/index.html?k=' + KEY + '&v=ct', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 90; i++) { await sleep(500); if (await page.evaluate(() => !!(window.__ct4 && window.__ct4.__st && window.__ct4.__in)).catch(() => false)) break; }
  await page.evaluate(() => { try { window.__ct4.pad && window.__ct4.pad(!0); } catch (e) {} });
  await sleep(1500);
  await page.evaluate(() => window.__ct4.__tp(500, -60, 0, 0));
  await sleep(800);
  const read = () => page.evaluate(() => { const st = window.__ct4.__st(); const p = window.__ct4.vehicle.pos(); const i = window.__ct4.__inp(); return { q: st, v: window.__ct4.vehicle.speed(), h: window.__ct4.vehicle.heading(), x: p[0], y: p[1], z: p[2], inp: i }; });
  const tiltOf = (q) => Math.acos(Math.max(-1, Math.min(1, 1 - 2 * (q.qx * q.qx + q.qz * q.qz)))) * DEG;
  const slipOf = (q, h) => { const sp = Math.hypot(q.vx, q.vz); if (sp < 1.5) return 0; let s = Math.acos(Math.max(-1, Math.min(1, (q.vx * Math.sin(h) + q.vz * Math.cos(h)) / sp))) * DEG; if (s > 90) s = 180 - s; return s; };
  await page.evaluate(() => window.__ct4.__in({ up: true }));
  const t0 = Date.now(); let vAt = 0, accelMs = 0, chk = null;
  while (Date.now() - t0 < 60000) {
    const s = await read(); vAt = s.v; chk = s.inp;
    if (s.v >= TARGET) { accelMs = Date.now() - t0; break; }
    await sleep(120);
  }
  const vEnter = vAt;
  const steer = MODE === 'gentle' ? { up: true } : { up: true, right: true };
  await page.evaluate((k) => window.__ct4.__in(k), steer);
  if (MODE === 'gentle') { await sleep(3000); await page.evaluate(() => window.__ct4.__in({ up: true })); }
  const t1 = Date.now();
  let maxTilt = 0, maxSlip = 0, flipV = null, atMax = null, shot = false, peakShot = false, steerSeen = null;
  const cross = {}; const trace = [];
  while (Date.now() - t1 < TURN_MS) {
    const s = await read(); if (steerSeen === null) steerSeen = s.inp;
    const tilt = tiltOf(s.q), slip = slipOf(s.q, s.h);
    if (tilt > maxTilt) { maxTilt = tilt; atMax = { v: +s.v.toFixed(1), slip: +slip.toFixed(1), x: +s.x.toFixed(0), z: +s.z.toFixed(0) }; }
    if (slip > maxSlip) maxSlip = slip;
    for (const th of [10, 25, 45, 90]) if (!cross[th] && tilt >= th) { cross[th] = +s.v.toFixed(1); if (th === 90) flipV = +s.v.toFixed(1); }
    if (!shot && tilt > 90) { shot = true; try { await page.screenshot({ path: '/downloads/qa4-flip-' + TAG + '.png' }); } catch (e) {} }
    if (!peakShot && tilt > 30) { peakShot = true; try { await page.screenshot({ path: '/downloads/qa4-peak-' + TAG + '.png' }); } catch (e) {} }
    trace.push([+s.v.toFixed(0), +tilt.toFixed(0), +slip.toFixed(0), +s.x.toFixed(0), +s.y.toFixed(1), +s.z.toFixed(0)]);
    await sleep(120);
  }
  if (!shot && !peakShot) { try { await page.screenshot({ path: '/downloads/qa4-end-' + TAG + '.png' }); } catch (e) {} }
  await page.evaluate(() => window.__ct4.__in({}));
  console.log(JSON.stringify({ build, md5, mode: MODE, target: TARGET, vEnter: +vEnter.toFixed(1), accelMs, steerSeen, maxTilt: +maxTilt.toFixed(1), atMax, maxSlip: +maxSlip.toFixed(1), flipV, cross, trace: trace.filter((_, i) => i % 3 === 0) }));
  await browser.close(); srv.close();
})().catch((e) => { console.error('ERR', e); process.exit(1); });
