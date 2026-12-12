// arrowcheck.js — regression check: is a large flat (road-level) mesh sitting on the asphalt,
// e.g. the goal arrow drawn as an unstyled SVG showing up as a giant yellow triangle?
// Enumerates scene.meshes, keeps flat + large + near-ground ones, reports name/size/position/colour.
const https = require('https');
const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const EXPECT = process.argv[2] || null;
const get = (u) => new Promise((res, rej) => https.get(u, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(Buffer.concat(c).toString())); }).on('error', rej));
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
(async () => {
  const html = await get(GAME + '?k=' + KEY + '&v=ct');
  const bn = (html.match(/bundle\.b\d+\.js/) || [])[0];
  const js = await get(GAME + bn);
  const build = js.match(/__ct4=\{build:"(b\d+)"/)[1];
  const md5 = require('crypto').createHash('md5').update(js).digest('hex');
  if (EXPECT && build !== EXPECT) { console.log('FAIL tag', build, '!=', EXPECT, 'md5', md5); process.exit(1); }
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 900, height: 560 });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await page.goto(GAME + '?k=' + KEY + '&v=ct', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 100; i++) { await sleep(500); const ok = await page.evaluate(() => !!(window.__ct4 && window.__ct4.scene)).catch(() => false); if (ok) break; }
  await sleep(6000);
  const res = await page.evaluate(() => {
    const scene = window.__ct4.scene;
    const out = [];
    for (const m of scene.meshes) {
      if (!m.getTotalVertices || m.getTotalVertices() === 0) continue;
      let bb; try { bb = m.getHierarchyBoundingVectors(true); } catch (e) { continue; }
      if (!bb || !bb.min || !bb.max) continue;
      const sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y, sz = bb.max.z - bb.min.z;
      const flat = sy < 0.8, big = Math.max(sx, sz) > 3, low = bb.min.y < 2.5;
      if (!(flat && big && low)) continue;
      const mat = m.material || {};
      const col = mat.albedoColor || mat.diffuseColor || null;
      const hex = col ? '#' + [col.r, col.g, col.b].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('') : null;
      out.push({ name: m.name, sx: +sx.toFixed(1), sy: +sy.toFixed(2), sz: +sz.toFixed(1), x: +((bb.min.x + bb.max.x) / 2).toFixed(1), y: +((bb.min.y + bb.max.y) / 2).toFixed(2), z: +((bb.min.z + bb.max.z) / 2).toFixed(1), colour: hex, visible: m.isVisible !== false, material: mat.name || null });
    }
    out.sort((a, b) => (b.sx * b.sz) - (a.sx * a.sz));
    const car = window.__ct4.vehicle.pos();
    return { total: scene.meshes.length, flagged: out.length, top: out.slice(0, 12), car: [+car[0].toFixed(1), +car[2].toFixed(1)] };
  });
  await page.screenshot({ path: '/downloads/qa4-arrowcheck-' + build + '.png' });
  console.log(JSON.stringify({ build, md5, ...res, errs }));
  await browser.close();
})().catch((e) => { console.error('ERR', e); process.exit(1); });
