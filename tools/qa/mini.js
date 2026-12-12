const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  p.on('console', (m) => console.log('CONSOLE', m.type(), m.text().slice(0, 120)));
  p.on('requestfailed', (r) => console.log('FAILED', r.url().slice(-40), r.failure() && r.failure().errorText));
  try {
    const r = await p.goto(process.argv[2], { waitUntil: 'domcontentloaded', timeout: 45000 });
    console.log('status', r && r.status(), 'url', p.url());
    await new Promise((res) => setTimeout(res, 3000));
    const t = await p.evaluate(() => ({ hasQa: !!window.__qa, hasLobby: !!document.querySelector('#lobby'), title: document.title, txt: (document.body.innerText || '').slice(0, 80) }));
    console.log(JSON.stringify(t));
  } catch (e) { console.log('ERR', e.message); }
  await b.close();
})();
