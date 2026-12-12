const {bundleName,readBuild,normalizeBuild,localIndex,physicsAnchors}=require('./build-source');
// arrow2.js — look at the job target itself: teleport the car near the job ring, screenshot it,
// and list any yellow-ish mesh (the unstyled-arrow regression) anywhere in the scene.
const https = require('https');
const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const EXPECT = process.argv[2] || null;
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
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 900, height: 560 });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  await page.goto(GAME + '?k=' + KEY + '&v=ct&padtest', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 100; i++) { await sleep(500); const ok = await page.evaluate(() => !!(window.__ct4 && window.__ct4.scene && window.__qa && window.__qa.teleport)).catch(() => false); if (ok) break; }
  await sleep(6000);
  const ring = await page.evaluate(() => {
    const m = window.__ct4.scene.meshes.find((x) => /jobRing/i.test(x.name));
    if (!m) return null;
    const bb = m.getHierarchyBoundingVectors(true);
    return { x: +((bb.min.x + bb.max.x) / 2).toFixed(1), z: +((bb.min.z + bb.max.z) / 2).toFixed(1) };
  });
  if (!ring) { console.log(JSON.stringify({ build, md5, err: 'jobRing not found', errs })); await browser.close(); return; }
  await page.evaluate((x, z) => window.__qa.teleport(x - 4, z - 16, 0, 0), ring.x, ring.z);
  await sleep(2500);
  const yellow = await page.evaluate(() => {
    const out = [];
    for (const m of window.__ct4.scene.meshes) {
      if (!m.getTotalVertices || m.getTotalVertices() === 0 || m.isVisible === false) continue;
      const mat = m.material || {};
      const col = mat.albedoColor || mat.diffuseColor || null;
      if (!col) continue;
      if (!(col.r > 0.6 && col.g > 0.45 && col.b < 0.4)) continue;
      let bb; try { bb = m.getHierarchyBoundingVectors(true); } catch (e) { continue; }
      const sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y, sz = bb.max.z - bb.min.z;
      out.push({ name: m.name, size: [+sx.toFixed(1), +sy.toFixed(2), +sz.toFixed(1)], at: [+((bb.min.x + bb.max.x) / 2).toFixed(1), +((bb.min.z + bb.max.z) / 2).toFixed(1)], colour: '#' + [col.r, col.g, col.b].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('') });
    }
    return out;
  });
  await page.screenshot({ path: '/downloads/qa4-jobtarget-' + build + '.png' });
  console.log(JSON.stringify({ build, md5, ring, yellowCount: yellow.length, yellow: yellow.slice(0, 10), errs }));
  await browser.close();
})().catch((e) => { console.error('ERR', e); process.exit(1); });
