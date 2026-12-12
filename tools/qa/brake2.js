#!/usr/bin/env node
// qa4/brake2.js — فحصين دائمين على سلوك الفرملة (مش على القياس):
//   1) الرجوع من الثبات: وقّف، استمر ماسك الفرامل، سجّل السرعة عند 0.2/0.5/1.0/2.5 ث محاكاة.
//      المطلوب: مفيش حركة قبل 0.3 ث · السرعة عند 2.5 ث ≤ 9 كم/س.
//   2) الوقوف النظيف: وقّف، سيب الفرامل، 3 ث محاكاة — لازم تفضل صفر.
//
// زمن المحاكاة هنا مش زمن حقيقي: على الرندر البرمجي الإطار بياخد ~0.5 ث واللعبة بتتقدم
// 0.05 ث لكل إطار (سقف الـdt)، فبنعدّ الإطارات: 1 إطار = 0.05 ث محاكاة.
//
// Usage: node qa4/brake2.js [--kmh 60] [--expect-build b54]

const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), https = require('https');
const puppeteer = require('puppeteer-core');
const ARG = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = ARG('expect-build', null);
const KMH = Number(ARG('kmh', 60));
const DT = 0.05;                       // سقف الخطوة في main.js
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = (u) => new Promise((res, rej) => https.get(u, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(Buffer.concat(c).toString())); }).on('error', rej));

function patchBundle(js) {
  const b = js.match(/__ct4=\{build:"(b\d+)"/);
  if (!b) throw new Error('cannot locate __ct4 build tag');
  const build = b[1];
  const e = js.match(/Math\.min\(\.05,([\w$]+)\.getDeltaTime\(\)\/1e3\)/);
  if (!e) throw new Error('cannot locate the frame delta cap');
  const engine = e[1];
  const w = js.match(/([\w$]+)\.update\(([\w$]+),([\w$]+)\),([\w$]+)\.step\(\)/);
  if (!w) throw new Error('cannot locate world.step');
  const taxi = w[1], world = w[4];
  const hook = '__ct4={build:"' + build + '",__world:' + world +

    ',__tp:(x,z,yaw,v)=>{try{' + taxi + '.body.setTranslation({x:x,y:1.2,z:z},true);' +
    taxi + '.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);' +
    taxi + '.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);' +
    taxi + '.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}';
  const out = js.replace('__ct4={build:"' + build + '"', hook);
  if (out.indexOf('__tp') < 0) throw new Error('teleport hook not applied');
  return { js: out, build };
}
function serve(dir) {
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
    fs.readFile(path.join(dir, p), (e, b) => {
      if (e) { r.writeHead(404); return r.end('x'); }
      r.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); r.end(b);
    });
  });
  return new Promise((res) => srv.listen(0, '127.0.0.1', () => res(srv)));
}

(async () => {
  const html = await get(GAME + '?k=' + KEY + '&v=brake2');
  const bn = (html.match(/bundle\.b\d+\.js/) || [])[0];
  if (!bn) throw new Error('no bundle in index.html');
  const p = patchBundle(await get(GAME + bn));
  console.log('live', bn, '· build', p.build);
  if (EXPECT && p.build !== EXPECT) { console.log('FAIL · التاج', p.build, '≠', EXPECT); process.exit(1); }

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct4b2-'));
  fs.writeFileSync(path.join(dir, 'bundle.local.js'), p.js);
  fs.writeFileSync(path.join(dir, 'index.html'), html.replace(/bundle\.b\d+\.js/, 'bundle.local.js'));
  const srv = await serve(dir);
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 320, height: 240 });
  page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 140)));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/index.html?k=' + KEY + '&v=brake2', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 90; i++) { await sleep(500); if (await page.evaluate(() => !!(window.__ct4 && window.__ct4.__tp)).catch(() => false)) break; }
  await page.evaluate(() => { window.__fcount = 0; (function l() { window.__fcount++; requestAnimationFrame(l); })(); });
  await page.evaluate(() => { try { window.__ct4.pad && window.__ct4.pad(!0); } catch (e) {} });
  await sleep(1200);

  const st = () => page.evaluate(() => ({ v: +window.__ct4.vehicle.speed().toFixed(2), f: window.__fcount }));

  async function stopTheCar() {                    // يرجع (سرعة الوقوف, رقم الإطار عند الوقوف)
    await page.evaluate((v) => window.__ct4.__tp(500, -60, 0, v), KMH / 3.6);
    await sleep(400);
    await page.keyboard.down('KeyS');
    let s = null;
    for (let i = 0; i < 400; i++) {
      s = await st();
      // الوقوف = أول عيّنة قريبة من الصفر (مش أي سرعة سالبة: الرجوع بيدخل بعد الوقوف)
      if (s.v <= 1.0 && s.v >= -0.3) break;
      await sleep(40);
    }
    return s;
  }

  let fails = 0;

  // ---------- 1) الرجوع من الثبات ----------
  {
    const s0 = await stopTheCar();
    console.log('   (سرعة لحظة اعتبارها وقفت: ' + s0.v + ' كم/س)');
    const f0 = s0.f, t0 = Date.now();
    const want = [0.2, 0.5, 1.0, 2.5], got = {};
    let idx = 0;
    while (idx < want.length && Date.now() - t0 < 60000) {
      const s = await st();
      const sim = (s.f - f0) * DT;
      while (idx < want.length && sim >= want[idx]) { got[want[idx]] = s.v; idx++; }
      await sleep(50);
    }
    await page.keyboard.up('KeyS');
    const v02 = got[0.2], v05 = got[0.5], v10 = got[1.0], v25 = got[2.5];
    const noEarly = (v02 != null && Math.abs(v02) <= 0.5);
    const limited = (v25 != null && Math.abs(v25) <= 9);
    const ok = noEarly && limited;
    if (!ok) fails++;
    console.log((ok ? 'PASS' : 'FAIL') + ' · الرجوع من الثبات (فرامل ماسكة) · ' +
      '0.2ث: ' + (v02 == null ? '—' : v02) + ' · 0.5ث: ' + (v05 == null ? '—' : v05) +
      ' · 1ث: ' + (v10 == null ? '—' : v10) + ' · 2.5ث: ' + (v25 == null ? '—' : v25) + ' كم/س' +
      ' · (المطلوب: مفيش حركة قبل 0.3ث، و2.5ث ≤ 9)');
  }

  // ---------- 2) الوقوف النظيف ----------
  // اللاعب بيسيب الفرامل وهو لسه بيتحرك (مش بعد ما يقف)، والعربية لازم تستقر على صفر.
  {
    await page.evaluate((v) => window.__ct4.__tp(500, -60, 0, v), KMH / 3.6);
    await sleep(400);
    await page.keyboard.down('KeyS');
    for (let i = 0; i < 400; i++) {
      const s = await st();
      if (s.v <= 6) break;
      await sleep(40);
    }
    await page.keyboard.up('KeyS');
    let s0 = null;
    for (let i = 0; i < 200; i++) {
      s0 = await st();
      if (Math.abs(s0.v) <= 0.3) break;
      await sleep(40);
    }
    console.log('   (استقرت عند ' + (s0 ? s0.v : '—') + ' كم/س)');
    const f0 = s0.f, t0 = Date.now();
    const marks = [0.5, 1.0, 2.0, 3.0], got = {};
    let idx = 0, worst = 0;
    while (idx < marks.length && Date.now() - t0 < 70000) {
      const s = await st();
      worst = Math.max(worst, Math.abs(s.v));
      const sim = (s.f - f0) * DT;
      while (idx < marks.length && sim >= marks[idx]) { got[marks[idx]] = s.v; idx++; }
      await sleep(50);
    }
    const ok = marks.every((m) => got[m] != null && Math.abs(got[m]) <= 0.5);
    if (!ok) fails++;
    console.log((ok ? 'PASS' : 'FAIL') + ' · الوقوف النظيف بعد سيب الفرامل · أقصى سرعة في 3 ث: ' + worst.toFixed(2) + ' كم/س' +
      ' · 0.5ث: ' + got[0.5] + ' · 1ث: ' + got[1.0] + ' · 2ث: ' + got[2.0] + ' · 3ث: ' + got[3.0]);
  }

  await browser.close(); srv.close();
  console.log(fails ? 'النتيجة: ' + fails + ' فشل' : 'النتيجة: كله PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
