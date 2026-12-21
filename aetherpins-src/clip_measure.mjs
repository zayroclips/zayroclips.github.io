import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--hide-scrollbars'] });
const out = [];
for (const lang of ['en','ar','hi','tr','vi']) {
  const p = await b.newPage();
  await p.setViewport({ width: 360, height: 640, isMobile: true, hasTouch: true });
  await p.goto('http://127.0.0.1:8093/', { waitUntil: 'domcontentloaded' });
  await p.evaluate((l) => localStorage.setItem('aetherpins3d.v2', JSON.stringify({ stars: Array(100).fill(3), coins: 500, inv: { hint: 5, time: 5, skip: 5 }, wb: [true,true,true], lang: l, sound: false, hq: false, seen: ['trap','ordered','wind','fragile','magnet','door','sort','bounce'] })), lang);
  await p.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2200));
  await p.evaluate(() => { const el = document.querySelector('[data-act="lv"][data-i="0"]'); if (el) el.click(); });
  await new Promise(r => setTimeout(r, 1400));
  out.push(await p.evaluate((l) => {
    const h = document.getElementById('hint'); const win = h.querySelector('.hintIn') || h;
    const hr = h.getBoundingClientRect();
    return { lang: l, hintH: Math.round(hr.height), scrollH: Math.round(win.scrollHeight), clientH: Math.round(win.clientHeight),
             clipped: Math.max(0, Math.round(win.scrollHeight - win.clientHeight)), textLen: (h.textContent||'').length };
  }, lang));
  await p.close();
}
console.log(JSON.stringify(out, null, 1));
await b.close();
