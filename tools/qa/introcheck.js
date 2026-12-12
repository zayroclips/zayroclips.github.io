const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(process.argv[2], { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(6000);
  const st = () => p.evaluate(() => {
    const i = document.getElementById('intro'); const r = i ? i.getBoundingClientRect() : null;
    const c = document.getElementById('ct4card'); const cr = c ? c.getBoundingClientRect() : null;
    return { introVis: !!(r && r.width > 0 && getComputedStyle(i).display !== 'none'), introW: r ? Math.round(r.width) : 0, cardVis: !!(cr && cr.width > 50), txt: (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 90), ls: Object.keys(localStorage) };
  });
  const play = await p.evaluate(() => { const el = document.querySelector('[data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await p.mouse.click(play.x, play.y); await sleep(2500);
  console.log('after-play', JSON.stringify(await st()));
  const ip = await p.evaluate(() => { const el = document.getElementById('intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (ip) { await p.mouse.click(ip.x, ip.y); await sleep(2000); }
  console.log('after-intro', JSON.stringify(await st()));
  await sleep(8000);
  console.log('idle-8s', JSON.stringify(await st()));
  // اضغط صف زبون
  const row = await p.evaluate(() => { const pn = document.getElementById('paxPanel'); if (!pn) return null; const kid = [...pn.children].find((c) => c.getBoundingClientRect().width > 40); if (!kid) return null; const r = kid.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; });
  if (row) { await p.mouse.click(row.x, row.y); await sleep(2000); }
  console.log('after-row', JSON.stringify(await st()));
  // دوس بنزين 3 ثواني
  await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp', bubbles: true })));
  await sleep(3000);
  await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowUp', bubbles: true })));
  console.log('after-gas', JSON.stringify(await st()));
  await p.screenshot({ path: '/downloads/prod-gas.png' });
  await b.close();
})();
