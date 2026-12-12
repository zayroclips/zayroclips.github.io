const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  const scripts = [];
  p.on('response', (r) => { if (/bundle/.test(r.url())) scripts.push(r.url().split('/').pop()); });
  await p.goto(process.argv[2], { waitUntil: 'domcontentloaded', timeout: 45000 });
  await new Promise((r) => setTimeout(r, 6000));
  const t = await p.evaluate(() => ({ hasQa: !!window.__qa, ct4: window.__ct4 ? Object.keys(window.__ct4).length : null, src: (document.querySelector('script[src*="bundle"]') || {}).src }));
  console.log(JSON.stringify({ scripts, ...t }));
  await b.close();
})();
