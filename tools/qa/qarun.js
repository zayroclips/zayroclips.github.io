// qarun.js — run the BUILD'S OWN deterministic QA tests (?padtest enables window.__qa) and print JSON.
// Uses fixed 16.7 ms steps inside the page, so results do not depend on the slow headless frame rate.
// dt is NOT lifted here: the verdict is valid for stability.
const https = require('https');
const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const EXPECT = process.argv[2] || 'b58';
const TESTS = (process.argv[3] || 'radiusTest').split(',');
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
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 640, height: 400 });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
  await page.goto(GAME + '?k=' + KEY + '&v=ct&padtest', { waitUntil: 'domcontentloaded' });
  let ok = false;
  for (let i = 0; i < 100; i++) { await sleep(500); ok = await page.evaluate(() => !!(window.__qa && window.__ct4)).catch(() => false); if (ok) break; }
  if (!ok) { console.log('NO __qa'); await browser.close(); process.exit(1); }
  await sleep(2000);
  for (const t of TESTS) {
    const r = await page.evaluate((name) => { try { return { name, out: window.__qa[name]() }; } catch (e) { return { name, err: String(e) }; } }, t);
    console.log('TEST', JSON.stringify(r));
  }
  const info = await page.evaluate(() => { try { return window.__qa.info(); } catch (e) { return String(e); } });
  console.log('INFO', JSON.stringify({ build, md5, info, errs }));
  await browser.close();
})().catch((e) => { console.error('ERR', e); process.exit(1); });
