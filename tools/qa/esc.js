'use strict';
/* qa4/esc.js — Esc: ضغطتين سريعتين مقابل key repeat
 *
 * بيبعت أحداث كيبورد حقيقية (CDP Input.dispatchKeyEvent) على الصفحة الحية، ويسجّل
 * بعد كل حدث: هل شاشة الإيقاف مفتوحة (#screen) وهل اللعبة متوقفة (__qa.state().paused)،
 * وكل تبديل في القائمة. والـ key repeat بيتبعت بـ autoRepeat:true بدون keyup.
 *
 * node qa4/esc.js [expectedBuild]
 */
const https = require('https'), crypto = require('crypto'), fs = require('fs'), path = require('path');
const puppeteer = require('puppeteer-core');
const { bundleName, readBuild } = require('./build-source');

const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const OUTDIR = path.join(__dirname, 'logs', process.argv[3] || 'esc');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = (u) => new Promise((res, rej) => https.get(u, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(Buffer.concat(c).toString())); }).on('error', rej));

(async () => {
  const html = await get(GAME + '?k=' + KEY + '&v=ct');
  const bn = bundleName(html);
  const js = await get(GAME + bn);
  const build = readBuild(js);
  const md5 = crypto.createHash('md5').update(js).digest('hex');
  if (EXPECT && build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build, md5 })); process.exit(1); }

  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const errs = []; const failed = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  page.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url().slice(-60)); });
  const client = await page.target().createCDPSession();

  await page.goto(GAME + '?k=' + KEY + '&v=ct&qa=1', { waitUntil: 'domcontentloaded' });
  let ok = false;
  for (let i = 0; i < 120; i++) { await sleep(500); ok = await page.evaluate(() => !!(window.__ct4 && window.__qa)).catch(() => false); if (ok) break; }
  if (!ok) { console.log(JSON.stringify({ fail: 'no qa', build, md5, errs, failed })); await browser.close(); process.exit(1); }

  await page.evaluate(() => {
    window.__keys = [];
    addEventListener('keydown', (e) => window.__keys.push({ code: e.code, repeat: !!e.repeat, t: Math.round(performance.now()) }), true);
    window.__qa.noRender(true);
    window.__qa.step(4, 16.7);
  });

  const st = () => page.evaluate(() => {
    const hid = (id) => { const e = document.getElementById(id); return !e ? null : !!e.hidden; };
    return {
      paused: !!window.__qa.state().paused,
      screenOpen: !hid('screen'),
      mapBig: !!(window.__ct4.map() && window.__ct4.map().big),
      garage: !hid('garage'), chals: !hid('chals'), race: !hid('race'), dlg: !hid('dlg'),
      kmh: +window.__ct4.vehicle.speed().toFixed(1)
    };
  });
  const key = (type, autoRepeat) => client.send('Input.dispatchKeyEvent', {
    type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27, autoRepeat: !!autoRepeat
  });
  const step = () => page.evaluate(() => window.__qa.step(2, 16.7));

  const out = { build, md5, cases: [], errs, failed };
  fs.mkdirSync(OUTDIR, { recursive: true });
  try {
    // 0) نقطة البداية: مفيش شاشات مفتوحة
    out.start = await st();
    if (out.start.paused || out.start.screenOpen) { await key('rawKeyDown'); await key('keyUp'); await step(); out.startAfterClose = await st(); }

    // 1) ضغطة واحدة عادية
    const c1 = { name: 'single_press', events: [] };
    await key('rawKeyDown'); await step(); c1.events.push({ ev: 'keydown', state: await st() });
    await page.screenshot({ path: path.join(OUTDIR, 'esc-after-single.png') });
    await key('keyUp'); await step(); c1.events.push({ ev: 'keyup', state: await st() });
    out.cases.push(c1);

    // 2) ضغطة تانية (تقفل)
    const c2 = { name: 'second_press_closes', events: [] };
    await key('rawKeyDown'); await step(); c2.events.push({ ev: 'keydown', state: await st() });
    await key('keyUp'); await step(); c2.events.push({ ev: 'keyup', state: await st() });
    out.cases.push(c2);

    // 3) ضغطتين سريعتين (60 مللي بينهم) — كل ضغطة كاملة down/up
    const c3 = { name: 'double_fast_60ms', events: [] };
    await key('rawKeyDown'); await step(); c3.events.push({ ev: 'down1', state: await st() });
    await key('keyUp'); await sleep(60); await step(); c3.events.push({ ev: 'up1+60ms', state: await st() });
    await key('rawKeyDown'); await step(); c3.events.push({ ev: 'down2', state: await st() });
    await key('keyUp'); await step(); c3.events.push({ ev: 'up2', state: await st() });
    out.cases.push(c3);

    // 4) ضغطتين أسرع (20 مللي) — بنسجّل الحالة بعد كل حدث من الأربعة
    const c4 = { name: 'double_very_fast_20ms', events: [] };
    await key('rawKeyDown'); await step(); c4.events.push({ ev: 'down1', state: await st() });
    await key('keyUp'); await step(); c4.events.push({ ev: 'up1', state: await st() });
    await sleep(20);
    await key('rawKeyDown'); await step(); c4.events.push({ ev: 'down2', state: await st() });
    await key('keyUp'); await step(); c4.events.push({ ev: 'up2', state: await st() });
    out.cases.push(c4);
    // نظّف: لو فضلت مفتوحة اقفلها
    let s = await st();
    if (s.paused || s.screenOpen) { await key('rawKeyDown'); await key('keyUp'); await step(); out.cleanup1 = await st(); }

    // 5) key repeat: ضغطة واحدة ممسوكة + 5 أحداث autoRepeat بدون keyup
    const c5 = { name: 'held_key_repeat', events: [] };
    await key('rawKeyDown'); await step(); c5.events.push({ ev: 'down(autoRepeat=false)', state: await st() });
    for (let i = 1; i <= 5; i++) { await key('rawKeyDown', true); await step(); c5.events.push({ ev: 'repeat#' + i, state: await st() }); }
    await key('keyUp'); await step(); c5.events.push({ ev: 'keyup', state: await st() });
    out.cases.push(c5);
    s = await st();
    if (s.paused || s.screenOpen) { await key('rawKeyDown'); await key('keyUp'); await step(); out.cleanup2 = await st(); }

    // 6) أولوية Esc: الخريطة الكبيرة تتقفل قبل ما اللعبة تتوقف
    const c6 = { name: 'map_closes_before_pause', events: [] };
    await page.evaluate(() => window.__ct4.toggleMap(true)); await step();
    c6.events.push({ ev: 'map_open', state: await st() });
    await key('rawKeyDown'); await step(); c6.events.push({ ev: 'esc1', state: await st() });
    await key('keyUp'); await step(); c6.events.push({ ev: 'esc2', state: await st() });
    out.cases.push(c6);
    s = await st();
    if (s.paused || s.screenOpen) { await key('rawKeyDown'); await key('keyUp'); await step(); out.cleanup3 = await st(); }

    out.keyLog = await page.evaluate(() => window.__keys.slice(0, 40));
    out.final = await st();
    out.keyCount = await page.evaluate(() => window.__keys.length);
  } catch (e) {
    out.error = String(e && e.message || e);
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
