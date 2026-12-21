/* يقيس صندوق التعليمات وشاشة القائمة فى الخمس لغات على مقاسين.
   المطلوب: صندوق التعليمات = سطرين بالظبط، و٠ بكسل ظاهر من السطر التالت،
   ومفيش نص مقطوع فى أى عنصر على شاشة القائمة.
   التشغيل: python3 -m http.server 8099 --directory dist & node scripts/measure-note-and-menu.mjs
   الخروج بكود 1 لو أى قياس فشل. */
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE || 'http://127.0.0.1:8099/';
const LANGS = ['en', 'ar', 'hi', 'tr', 'vi'];
const VIEWS = [{ w: 900, h: 700, name: '900x700' }, { w: 360, h: 640, name: '360x640' }];
const SAVE = (l) => JSON.stringify({ stars: Array(100).fill(3), coins: 500, inv: { hint: 5, time: 5, skip: 5 }, wb: [true, true, true], lang: l, sound: false, hq: false, seen: ['trap', 'ordered', 'wind', 'fragile', 'magnet', 'door', 'sort', 'bounce'] });

const b = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome', headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--hide-scrollbars'],
});
const rows = [];
let fails = 0;

for (const v of VIEWS) {
  for (const lang of LANGS) {
    const p = await b.newPage();
    await p.setViewport({ width: v.w, height: v.h, isMobile: v.w < 500, hasTouch: v.w < 500 });
    p.setDefaultNavigationTimeout(30000);
    /* الحفظ بيتحط قبل أول تحميل، فمفيش حاجة نعمل reload (الـreload كان بيقطع الـnavigation) */
    await p.evaluateOnNewDocument((s) => { try { localStorage.setItem('aetherpins3d.v2', s); } catch { /* private mode */ } }, SAVE(lang));
    await p.goto(BASE, { waitUntil: 'domcontentloaded' });
    await new Promise((r) => setTimeout(r, 2000));

    // شاشة القائمة: أى عنصر نصه مقطوع
    const menu = await p.evaluate(() => {
      const bad = [];
      for (const el of document.querySelectorAll('#scr-menu *')) {
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden') continue;
        if (el.children.length && !(el.textContent || '').trim()) continue;
        if (el.scrollHeight - el.clientHeight > 1 || el.scrollWidth - el.clientWidth > 1) {
          bad.push({ tag: el.tagName.toLowerCase(), id: el.id || '', clipY: el.scrollHeight - el.clientHeight, clipX: el.scrollWidth - el.clientWidth });
        }
      }
      return bad;
    });

    // مستوى 0: صندوق التعليمات
    await p.evaluate(() => { const el = document.querySelector('[data-act="lv"][data-i="0"]'); if (el) el.click(); });
    await new Promise((r) => setTimeout(r, 1400));
    const hint = await p.evaluate(() => {
      const h = document.getElementById('hint');
      const win = h.querySelector('.hintIn') || h;
      const lh = parseFloat(getComputedStyle(win).lineHeight) || 0;
      const ch = win.clientHeight, sh = win.scrollHeight;
      return { lh: +lh.toFixed(2), clientH: ch, scrollH: sh, lines: +(ch / lh).toFixed(3), thirdVisible: +Math.max(0, ch - 2 * lh).toFixed(2), boxClip: Math.max(0, h.scrollHeight - h.clientHeight) };
    });

    const bad = [];
    if (hint.lines > 2.001 || hint.lines < 1.9) bad.push(`سطور ظاهرة ${hint.lines} مش 2`);
    if (hint.thirdVisible > 0.01) bad.push(`ظاهر ${hint.thirdVisible}px من السطر التالت`);
    if (menu.length) bad.push(`قائمة: ${menu.length} عنصر مقطوع`);
    if (bad.length) fails++;
    rows.push({ view: v.name, lang, hint, menuClipped: menu.length, bad });
    await p.close();
  }
}

for (const r of rows) {
  console.log(`${r.view} ${r.lang} · lh=${r.hint.lh} clientH=${r.hint.clientH} lines=${r.hint.lines} third=${r.hint.thirdVisible}px · قائمة مقطوعة=${r.menuClipped} ${r.bad.length ? '✘ ' + r.bad.join(' · ') : '✔'}`);
}
console.log(fails === 0 ? `\nكله تمام: ${rows.length} قياس، صفر مقطوع، سطرين بالظبط.` : `\nفشل ${fails} من ${rows.length}.`);
await b.close();
process.exit(fails === 0 ? 0 : 1);
