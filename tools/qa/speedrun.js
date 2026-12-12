// speedrun.js — top speed check: full throttle 10 s on the flat pad, speed read every second.
// Read-only patch on the LIVE bundle (real dt cap 0.05, real substeps): only adds a teleport hook.
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), https = require('https');
const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const EXPECT = process.argv[2] || null;
const SECS = Number(process.argv[3] || 10);
const get = (u) => new Promise((res, rej) => https.get(u, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(Buffer.concat(c).toString())); }).on('error', rej));
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';

(async () => {
  const html = await get(GAME + '?k=' + KEY + '&v=sr');
  const bn = (html.match(/bundle\.b\d+\.js/) || [])[0];
  const js = await get(GAME + bn);
  const b = js.match(/__ct4=\{build:"(b\d+)"/);
  const build = b[1];
  if (EXPECT && build !== EXPECT) { console.log('FAIL tag', build, '!=', EXPECT); process.exit(1); }
  const w = js.match(/([\w$]+)\.update\(([\w$]+),([\w$]+)\),([\w$]+)\.step\(\)/);
  const taxi = w[1];
  const out = js.replace('__ct4={build:"' + build + '"', '__ct4={build:"' + build +
    '",__tp:(x,z,yaw,v)=>{try{' + taxi + '.body.setTranslation({x:x,y:1.2,z:z},true);' +
    taxi + '.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);' +
    taxi + '.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);' +
    taxi + '.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct4sr-'));
  fs.writeFileSync(path.join(dir, 'bundle.local.js'), out);
  fs.writeFileSync(path.join(dir, 'index.html'), html.replace(/bundle\.b\d+\.js/, 'bundle.local.js'));
  const srv = await new Promise((r) => { const s = http.createServer((q, res) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(dir, p), (e, bb) => { if (e) { res.writeHead(404); return res.end('x'); } res.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(bb); }); }); s.listen(0, '127.0.0.1', () => r(s)); });
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 320, height: 240 });
  page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 140)));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/index.html?k=' + KEY + '&v=sr', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 90; i++) { await sleep(500); if (await page.evaluate(() => !!(window.__ct4 && window.__ct4.__tp)).catch(() => false)) break; }
  await page.evaluate(() => { try { window.__ct4.pad && window.__ct4.pad(!0); } catch (e) {} });
  await sleep(1500);
  await page.evaluate(() => window.__ct4.__tp(500, -60, 0, 0));
  await sleep(800);
  console.log('build', build, '· live physics (dt cap 0.05) · pad');
  await page.keyboard.down('KeyW');
  const rows = [];
  for (let i = 0; i < SECS; i++) {
    await sleep(1000);
    const s = await page.evaluate(() => ({ v: +window.__ct4.vehicle.speed().toFixed(1), p: window.__ct4.vehicle.pos().map((n) => +n.toFixed(1)) }));
    rows.push([i + 1, s.v]);
    if (i === SECS - 1) console.log('final pos', JSON.stringify(s.p));
  }
  await page.keyboard.up('KeyW');
  const max = Math.max(...rows.map((r) => r[1]));
  console.log('per-second:', rows.map((r) => r[0] + 's ' + r[1]).join(' · '));
  console.log('max', max.toFixed(1), 'km/h · final', rows[rows.length - 1][1].toFixed(1), 'km/h');
  await browser.close(); srv.close();
})().catch((e) => { console.error('ERR', e); process.exit(1); });
