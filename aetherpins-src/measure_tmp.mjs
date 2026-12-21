import puppeteer from 'puppeteer-core';
const base = process.argv[2], lang = process.argv[3] || 'ar';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--hide-scrollbars'] });
const p = await b.newPage();
await p.goto(base, { waitUntil: 'domcontentloaded' });
await p.evaluate((l) => localStorage.setItem('aetherpins3d.v2', JSON.stringify({ stars: Array(100).fill(0), coins: 60, inv: { hint: 1, time: 1, skip: 1 }, wb: [false,false,false], lang: l, sound: false, hq: false, seen: [] })), lang);
await p.reload({ waitUntil: 'networkidle2' });
await new Promise(r => setTimeout(r, 2500));
const out = await p.evaluate(() => ({
  build: document.documentElement.dataset.build || '(none)',
  htmlLang: document.documentElement.lang,
  dir: document.documentElement.dir,
  nextText: (document.getElementById('next') || {}).textContent,
  nextDataK: (document.getElementById('next') || {}).getAttribute?.('data-k'),
  adButton: !!document.getElementById('b-ad2x'),
  adHidden: (document.getElementById('b-ad2x') || {}).hidden,
  play: (document.getElementById('play') || {}).textContent,
}));
console.log(JSON.stringify(out, null, 1));
await b.close();
