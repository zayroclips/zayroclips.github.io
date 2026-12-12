const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(process.argv[2], { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(6000);
  const r1 = await p.evaluate(() => { const el = document.querySelector('[data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, vis: getComputedStyle(el).display }; });
  console.log('btn', JSON.stringify(r1));
  if (r1) { await p.mouse.click(r1.x, r1.y); }
  await sleep(2500);
  const t1 = await p.evaluate(() => (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 160));
  console.log('after click:', t1);
  // لو فيه شاشة تعريف
  const ip = await p.evaluate(() => { const el = document.getElementById('intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: Math.round(r.width) }; });
  console.log('intro', JSON.stringify(ip));
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(2000); }
  const t2 = await p.evaluate(() => (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 200));
  console.log('after intro:', t2);
  await p.screenshot({ path: '/downloads/prod-city.png' });
  await b.close();
})();
