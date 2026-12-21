/* Walks every screen of the built game in one language and reports any visible text that still
   carries Latin letters. It is the check that catches a string a merge put back in English.
   Needs puppeteer-core and a Chrome binary (npm i -D puppeteer-core), then:
     python3 -m http.server 8099 --directory dist &
     node scripts/audit-text.mjs ar        (or hi / tr / vi / en)
   Output: every visible text per screen, plus `latin[]` = the offenders. */
import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE || 'http://127.0.0.1:8099/';
const LANG = process.argv[2] || 'ar';
// Brand line and keyboard keys are Latin in every language by design (they come from the writing
// team's file); anything else with a Latin letter is a hard-coded string.
const ALLOW = [/AETHERPINS/i, /THINK\. PULL\. SOLVE\./i, /\bEsc\b/];
const SAVE = JSON.stringify({ stars: Array(100).fill(0), coins: 60, inv: { hint: 1, time: 1, skip: 1 }, wb: [false, false, false], lang: LANG, sound: false, hq: false, seen: [] });

const collect = () => {
  const out = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const el = n.parentElement;
    if (!el || el.closest('script,style')) continue;
    if (!el.getClientRects().length) continue;
    const txt = (n.textContent || '').replace(/\s+/g, ' ').trim();
    if (!txt) continue;
    const where = el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : '');
    out.push({ where, txt });
  }
  return out;
};

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 640, deviceScaleFactor: 1 });
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.evaluate((s) => localStorage.setItem('aetherpins3d.v2', s), SAVE);
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await new Promise((r) => setTimeout(r, 1500));
const click = async (act) => { await page.evaluate((a) => document.querySelector(`[data-act="${a}"]`)?.click(), act); await new Promise((r) => setTimeout(r, 600)); };

const screens = {};
const grab = async (name) => { screens[name] = await page.evaluate(collect); };
await grab('menu');
await click('worlds'); await grab('worlds'); await click('back');
await click('shop'); await grab('shop'); await click('back');
await click('howto'); await grab('howto'); await click('back');
await click('settings'); await grab('settings'); await click('back');
await click('play'); await grab('tutorial'); await click('tutok');
await new Promise((r) => setTimeout(r, 1200)); await grab('game');
await click('pause'); await grab('pause'); await click('resume');
// force the win screen through the game's own event bus
await page.evaluate(() => { const a = window.__aether; a.game.failReason = 'lost'; a.game.bus.emit('state', 'won'); });
await new Promise((r) => setTimeout(r, 1200)); await grab('end');

const report = { lang: LANG, screens: {}, latin: [] };
for (const [name, rows] of Object.entries(screens)) {
  report.screens[name] = rows.map((r) => `${r.where}: ${r.txt}`);
  for (const r of rows) if (/[A-Za-z]/.test(r.txt) && !ALLOW.some((re) => re.test(r.txt))) report.latin.push(`${name} ${r.where}: ${r.txt}`);
}
console.log(JSON.stringify(report, null, 1));
await browser.close();
