const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 320, height: 240 });
  p.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 140)));
  await p.goto('https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/?k=k4dc15ee044f1e43091abf0d9d0102a2e&qa&v=nr', { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 90; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__qa && window.__qa.step)).catch(() => false)) break; }
  console.log('qa keys', JSON.stringify(await p.evaluate(() => Object.keys(window.__qa))));
  console.log('noRender type', await p.evaluate(() => typeof window.__qa.noRender));
  try { await p.evaluate(() => { try { window.__qa.noRender(!0); } catch (e) {} }); } catch (e) {}
  await sleep(1500);
  // قياس سرعة المحاكاة: نسجل السرعة كل ثانية والبنزين ماسك
  await p.evaluate(() => { try { window.__qa.pause(!1); } catch (e) {} });
  await p.keyboard.down('KeyW');
  const rows = [];
  for (let i = 0; i < 6; i++) { await sleep(1000); rows.push(await p.evaluate(() => { const s = window.__qa.state ? window.__qa.state() : null; const v = window.__ct4.vehicle; return { speed: v.speed(), state: s && Object.keys(s) }; }).catch(() => null)); }
  await p.keyboard.up('KeyW');
  console.log('per-second', JSON.stringify(rows));
  await b.close();
})().catch((e) => { console.error('ERR', e); process.exit(1); });
