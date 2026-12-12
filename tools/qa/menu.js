const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(process.argv[2], { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(6000);
  const btns = await p.evaluate(() => [...document.querySelectorAll('button,[role="button"],a')].filter((x) => x.getBoundingClientRect().width > 20).map((x) => { const r = x.getBoundingClientRect(); return { t: (x.innerText || x.id || '').trim().slice(0, 24), id: x.id, mode: x.dataset && x.dataset.mode, x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width) }; }));
  const txt = await p.evaluate(() => (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 300));
  console.log(JSON.stringify({ btns, txt }, null, 1));
  await b.close();
})();
