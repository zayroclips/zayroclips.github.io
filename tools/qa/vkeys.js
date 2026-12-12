const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 320, height: 240 });
  await p.goto('https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/?k=k4dc15ee044f1e43091abf0d9d0102a2e&v=vk', { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 90; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__ct4.vehicle)).catch(() => false)) break; }
  console.log(JSON.stringify(await p.evaluate(() => {
    const V = window.__ct4.vehicle;
    const out = { keys: Object.keys(V) };
    try { out.pos = V.pos(); } catch (e) { out.posErr = String(e).slice(0, 60); }
    try { out.speed = V.speed(); } catch (e) { out.speedErr = String(e).slice(0, 60); }
    try { out.rootKeys = V.root ? Object.keys(V.root).slice(0, 12) : null; } catch (e) { out.rootErr = String(e).slice(0, 60); }
    return out;
  })));
  await b.close();
})().catch((e) => { console.error('ERR', e); process.exit(1); });
