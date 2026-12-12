const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(process.argv[2], { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(6000);
  const play = await p.evaluate(() => { const el = document.querySelector('[data-mode="play"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await p.mouse.click(play.x, play.y); await sleep(2500);
  const ip = await p.evaluate(() => { const el = document.getElementById('intro'); if (!el) return null; const b = el.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (ip) { await p.mouse.click(ip.x, ip.y); }
  const snap = () => p.evaluate(() => {
    const i = document.getElementById('intro'); const r = i ? i.getBoundingClientRect() : null;
    const pn = document.getElementById('paxPanel'); const pr = pn ? pn.getBoundingClientRect() : null;
    const lb = document.querySelector('[data-mode="play"]'); const lr = lb ? lb.getBoundingClientRect() : null;
    return { intro: !!(r && r.width > 0), introW: r ? Math.round(r.width) : 0, panel: pr ? Math.round(pr.width) : 0, menuBtn: lr ? Math.round(lr.width) : 0, ls: Object.keys(localStorage), txt: (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 60) };
  });
  const rows = [];
  for (let i = 0; i < 18; i++) {
    await sleep(1000);
    const s = await snap();
    rows.push({ t: i + 1, ...s });
    if (s.intro && i > 1 && !global.__shot) { global.__shot = 1; await p.screenshot({ path: '/downloads/prod-intro-returned.png' }).catch(() => {}); }
  }
  console.log(JSON.stringify(rows, null, 1));
  await b.close();
})();
