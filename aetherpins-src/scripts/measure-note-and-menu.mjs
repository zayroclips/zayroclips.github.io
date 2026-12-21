import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'https://merge-test.zayroclips.pages.dev/aetherpins/';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--hide-scrollbars'] });
const out = {};
for (const [lang, w, h] of [['ar', 900, 700], ['en', 900, 700], ['ar', 360, 640]]) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.evaluate((l) => localStorage.setItem('aetherpins3d.v2', JSON.stringify({ stars: Array(100).fill(0), coins: 60, inv: { hint: 1, time: 1, skip: 1 }, wb: [false,false,false], lang: l, sound: false, hq: false, seen: ['door','trap','ordered','wind','fragile','magnet','sort','bounce'] })), lang);
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await new Promise((r) => setTimeout(r, 1500));
  // 1. ticks in the language menu
  await page.evaluate(() => document.querySelector('[data-act="lang"]')?.click());
  await new Promise((r) => setTimeout(r, 500));
  const ticks = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#langpick .lp-item')];
    return { total: rows.length, ticked: rows.filter((r) => (r.querySelector('.lp-badge')?.textContent || '').includes('✓')).length, pressed: rows.filter((r) => r.getAttribute('aria-pressed') === 'true').length, badges: rows.map((r) => (r.querySelector('.lp-code')?.textContent || '') + ':' + (r.querySelector('.lp-badge')?.textContent || '')) };
  });
  await page.keyboard.press('Escape');
  await new Promise((r) => setTimeout(r, 400));
  // 2. the in-level note at the bottom
  await page.evaluate(() => document.querySelector('[data-act="play"]')?.click());
  await new Promise((r) => setTimeout(r, 1300));
  const hint = await page.evaluate(() => {
    const el = document.querySelector('#hint .hintIn') || document.getElementById('hint');
    const cs = getComputedStyle(el);
    const tops = new Set();
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const r = document.createRange(); r.selectNodeContents(n);
      for (const b of r.getClientRects()) tops.add(Math.round(b.top));
    }
    const lineH = parseFloat(cs.lineHeight);
    const lines = tops.size;
    return { boxH: Math.round(el.getBoundingClientRect().height), clientH: el.clientHeight, scrollH: el.scrollHeight, lines, lineH, neededH: Math.round(lines * lineH), maxH: cs.maxHeight, overflow: cs.overflow, inlineStyle: el.getAttribute('style') || '', text: (el.textContent || '').replace(/\s+/g, ' ').slice(0, 90) };
  });
  out[`${lang}@${w}x${h}`] = { ticks, hint };
  await page.close();
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
