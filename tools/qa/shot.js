#!/usr/bin/env node
/* qa4/shot.js — صورة شاشة مع بانل التشخيص ظاهر (F3)
 * node shot.js --url https://... --out /downloads/shot.png [--mobile] [--drive 2500]
 * من غير --url بيشغّل الستب المحلي.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('puppeteer-core');

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); if (i < 0) return d; const v = process.argv[i + 1]; return v && !v.startsWith('--') ? v : true; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg' };

function serve(dir) {
  const s = http.createServer((q, r) => {
    let p = q.url.split('?')[0]; if (p === '/') p = '/index.html';
    fs.readFile(path.join(dir, p), (e, b) => {
      if (e) { r.writeHead(404); return r.end('x'); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      r.end(b);
    });
  });
  return new Promise((res) => s.listen(0, '127.0.0.1', () => res(s)));
}

(async () => {
  const mobile = !!arg('mobile', false);
  const out = String(arg('out', '/downloads/qa4-shot.png'));
  const drive = Number(arg('drive', 2500));
  let srv = null, base = arg('url', null);
  const dir = arg('dir', null);
  if (!base) {
    srv = await serve(path.resolve(dir ? String(dir) : path.join(__dirname, 'stub')));
    base = 'http://127.0.0.1:' + srv.address().port + '/';
  }

  const b = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio']
  });
  const p = await b.newPage();
  await p.setViewport(mobile ? { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { width: 1280, height: 800 });
  await p.goto(base, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'diag.js'), 'utf8') });
  await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'overlay.js'), 'utf8') });
  /* استنى المشهد */
  for (let i = 0; i < 90; i++) {
    const ok = await p.evaluate(() => !!(window.__diag && window.__diag.ready())).catch(() => false);
    if (ok) break;
    await sleep(500);
  }
  await sleep(1500);
  await p.evaluate(() => window.__diag.overlay.show());
  if (drive) { await p.keyboard.down('KeyW'); await sleep(drive); await p.keyboard.up('KeyW'); }
  await sleep(800);
  await p.screenshot({ path: out });
  console.log('الصورة: ' + out);
  console.log(await p.evaluate(() => window.__diag.overlay.element().textContent));
  await b.close();
  if (srv) srv.close();
})();
