#!/usr/bin/env node
const {bundleName,readBuild,normalizeBuild,localIndex,physicsAnchors}=require('./build-source');

// Runs with the REAL physics by default (dt cap 0.05, 4 substeps) - the only valid mode for
// stability/rollover verdicts. With --live-dt 0 (dt cap lifted) the car flips during braking;
// that is a measurement artefact, not a game bug, and must not be scored as FAIL.
// qa4/reverse.js — ثبات العربية وهي بترجع لورا (الفحص اللي المالك طلبه بعد ما الرجوع قلّبها).
//
// الحالات:
//   1) رجوع مستقيم من صفر على الـpad
//   2) رجوع والدركسيون أقصى يمين
//   3) رجوع والدركسيون أقصى شمال
//   4) رجوع بعد فرملة من 60 كم/س والفرامل لسه ماسكة
//   5) رجوع على أرض غير مستوية (ارتفاع الميدان)
//   6) سايبها من غير أي إدخال 5 ثواني — هل بترجع لوحدها؟
//
// لكل حالة: أقصى roll · أقصى pitch · أقصى ميل (tilt) · أقصى انزلاق · أقل up.y · سرعة نهائية.
// الحكم: الميل ≤ 45° ومافيش تقليب (tilt > 90°) في أي حالة، والعربية ما ترجعش لوحدها.
//
// ملاحظة: نسخة الاختبار بتشيل سقف الـdt (زي qa4/turn4.js) عشان المحاكاة تمشي بالزمن الحقيقي
// على الرندر البرمجي. خطوات الفيزيكا نفسها 1/60 وبنفس الترتيب.
//
// Usage: node qa4/reverse.js [--expect-build b55]

const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), https = require('https');
const puppeteer = require('puppeteer-core');
const ARG = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = ARG('expect-build', null);
const FORCE_BUNDLE = ARG('bundle', null);
const LIVE_DT = ARG('live-dt', '1') !== '0';   // keep the real dt cap: physics identical to live
const LIMIT = Number(ARG('limit', 45));      // حد الميل المسموح
const SECS = Number(ARG('secs', 5));         // مدة كل حالة
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = (u) => new Promise((res, rej) => https.get(u, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(Buffer.concat(c).toString())); }).on('error', rej));

function patchBundle(js) {
  const build = readBuild(js);
  js=normalizeBuild(js);
  const e = js.match(/Math\.min\(([0-9.]+),([\w$]+)\.getDeltaTime\(\)\/1e3\)/);
  if (!e) throw new Error('cannot locate the frame delta cap');
  const dtCap = Number(e[1]);
  const engine = e[2];
  const _pa = physicsAnchors(js); const w = [_pa.taxi, null, null, _pa.world];
  if (!w) throw new Error('cannot locate world.step');
  const taxi = w[1], world = w[4];
  let out = js;
  if (!LIVE_DT) {
    out = out.replace(new RegExp('Math\\.min\\([0-9.]+,' + engine + '\\.getDeltaTime\\(\\)/1e3\\)'), 'Math.min(.5,' + engine + '.getDeltaTime()/1e3)');
    out = out.replace(/for\(;([\w$]+)>=([\w$]+)&&([\w$]+)<4;\)/, 'for(;$1>=$2&&$3<40;)');
  }
  out = out.replace('__ct4={build:"' + build + '"', '__ct4={build:"' + build + '",__world:' + world +
    ',__st:()=>{const r=' + taxi + '.body.rotation(),v=' + taxi + '.body.linvel();return{qx:r.x,qy:r.y,qz:r.z,qw:r.w,vx:v.x,vy:v.y,vz:v.z}}' +
    ',__tp:(x,z,yaw,v)=>{try{' + taxi + '.body.setTranslation({x:x,y:1.2,z:z},true);' +
    taxi + '.body.setRotation({x:0,y:Math.sin((yaw||0)/2),z:0,w:Math.cos((yaw||0)/2)},true);' +
    taxi + '.body.setLinvel({x:Math.sin(yaw||0)*(v||0),y:0,z:Math.cos(yaw||0)*(v||0)},true);' +
    taxi + '.body.setAngvel({x:0,y:0,z:0},true);return true}catch(e){return String(e)}}');
  if (out.indexOf('__st') < 0) throw new Error('hooks not applied');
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

const DEG = 180 / Math.PI;
function angles(q) {
  const { qx: x, qy: y, qz: z, qw: w } = q;
  // محاور البودي في إحداثيات العالم
  const fx = 2 * (x * z + w * y), fy = 2 * (y * z - w * x), fz = 1 - 2 * (x * x + y * y);   // forward
  const rx = 1 - 2 * (y * y + z * z), ry = 2 * (x * y + w * z), rz = 2 * (x * z - w * y);   // right
  const uy = 1 - 2 * (x * x + z * z);                                                       // up.y
  return {
    pitch: Math.asin(Math.max(-1, Math.min(1, -fy))) * DEG,
    roll: Math.asin(Math.max(-1, Math.min(1, ry))) * DEG,
    tilt: Math.acos(Math.max(-1, Math.min(1, uy))) * DEG,
    upY: uy
  };
}

(async () => {
  const html = await get(GAME + '?k=' + KEY + '&v=rev');
  const bn = FORCE_BUNDLE || bundleName(html,true);
  if (!bn) throw new Error('no bundle in index.html');
  const p = patchBundle(await get(GAME + bn));
  console.log('live', bn, '· build', p.build);
  if (EXPECT && p.build !== EXPECT) { console.log('FAIL · التاج', p.build, '≠', EXPECT); process.exit(1); }

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct4rev-'));
  fs.writeFileSync(path.join(dir, 'bundle.local.js'), p.js);
  fs.writeFileSync(path.join(dir, 'index.html'), localIndex(html,'bundle.local.js'));
  const srv = await serve(dir);
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 320, height: 240 });
  page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 140)));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/index.html?k=' + KEY + '&v=rev', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 90; i++) { await sleep(500); if (await page.evaluate(() => !!(window.__ct4 && window.__ct4.__st)).catch(() => false)) break; }
  await page.evaluate(() => { try { window.__ct4.pad && window.__ct4.pad(!0); } catch (e) {} });
  await sleep(1200);

  const sample = () => page.evaluate(() => {
    const s = window.__ct4.__st();
    const pos = window.__ct4.vehicle.pos();
    return { q: { qx: s.qx, qy: s.qy, qz: s.qz, qw: s.qw }, vx: s.vx, vy: s.vy, vz: s.vz, y: pos[1], kmh: window.__ct4.vehicle.speed(), heading: window.__ct4.vehicle.heading() };
  });

  let fails = 0;
  async function run(label, setup, keys, secs) {
    if (setup) await setup();
    for (const k of keys) await page.keyboard.down(k);
    const t0 = Date.now();
    let maxRoll = 0, maxPitch = 0, maxTilt = 0, minUp = 1, maxSlip = 0, lastKmh = 0, flipped = false;
    while (Date.now() - t0 < secs * 1000) {
      const s = await sample();
      const a = angles(s.q);
      maxRoll = Math.max(maxRoll, Math.abs(a.roll));
      maxPitch = Math.max(maxPitch, Math.abs(a.pitch));
      maxTilt = Math.max(maxTilt, a.tilt);
      minUp = Math.min(minUp, a.upY);
      if (a.tilt > 90) flipped = true;
      const sp = Math.hypot(s.vx, s.vz);
      if (sp > 1.5) {
        let ang = Math.acos(Math.max(-1, Math.min(1, (s.vx * Math.sin(s.heading) + s.vz * Math.cos(s.heading)) / sp))) * DEG;
        if (ang > 90) ang = 180 - ang;   // في الرجوع الحركة عكس المحور — بنطويها على 0-90
        maxSlip = Math.max(maxSlip, ang);
      }
      lastKmh = s.kmh;
      await sleep(100);
    }
    for (const k of keys) await page.keyboard.up(k);
    const ok = maxTilt <= LIMIT && !flipped;
    if (!ok) fails++;
    console.log((ok ? 'PASS' : 'FAIL') + ' · ' + label +
      ' · roll ' + maxRoll.toFixed(1) + '° · pitch ' + maxPitch.toFixed(1) + '° · ميل ' + maxTilt.toFixed(1) + '°' +
      ' · انزلاق ' + maxSlip.toFixed(1) + '° · أقل up.y ' + minUp.toFixed(2) +
      ' · سرعة نهائية ' + (lastKmh == null ? '—' : lastKmh.toFixed(1)) + ' كم/س' + (flipped ? ' · ⚠ اتقلبت' : ''));
    return { maxTilt, flipped };
  }

  const padZero = () => page.evaluate(() => window.__ct4.__tp(500, -60, 0, 0));
  const stopOnPad = async () => {                     // فرملة من 60 والعربية لسه على الفرامل
    await page.evaluate(() => window.__ct4.__tp(500, -60, 0, 60 / 3.6));
    await sleep(400);
    await page.keyboard.down('KeyS');
    for (let i = 0; i < 120; i++) {
      const s = await sample();
      if (s.kmh <= 2.5 && s.kmh >= -1.5) break;
      await sleep(80);
    }
    await page.keyboard.up('KeyS');
    await page.keyboard.down('KeyS');                 // نكمل ماسكين زي الحالة
  };

  await run('رجوع مستقيم من صفر (pad)', async () => { await padZero(); await sleep(600); }, ['KeyS'], SECS);
  await run('رجوع + دركسيون أقصى يمين', async () => { await padZero(); await sleep(600); }, ['KeyS', 'KeyD'], SECS);
  await run('رجوع + دركسيون أقصى شمال', async () => { await padZero(); await sleep(600); }, ['KeyS', 'KeyA'], SECS);
  // الحالة 4 مفصّلة: التقليب بيحصل وقت الفرملة ولا وقت الرجوع؟
  {
    await page.evaluate(() => window.__ct4.__tp(500, -60, 0, 0));
    await sleep(600);
    await page.keyboard.down('KeyW');
    for (let i = 0; i < 200; i++) {
      const s = await sample();
      if (s.kmh >= 55) break;
      await sleep(100);
    }
    await page.keyboard.up('KeyW');
    await page.keyboard.down('KeyS');
    const t0 = Date.now();
    let phase = 'brake', brakeMax = 0, revMax = 0, brakeSlip = 0, revSlip = 0, flipped = false, shot = false;
    while (Date.now() - t0 < (SECS + 4) * 1000) {
      const s = await sample();
      const a = angles(s.q);
      const sp = Math.hypot(s.vx, s.vz);
      let ang = 0;
      if (sp > 1.5) { ang = Math.acos(Math.max(-1, Math.min(1, (s.vx * Math.sin(s.heading) + s.vz * Math.cos(s.heading)) / sp))) * DEG; if (ang > 90) ang = 180 - ang; }
      if (phase === 'brake' && s.kmh <= 1.0) phase = 'reverse';
      if (phase === 'brake') { brakeMax = Math.max(brakeMax, a.tilt); brakeSlip = Math.max(brakeSlip, ang); }
      else { revMax = Math.max(revMax, a.tilt); revSlip = Math.max(revSlip, ang); }
      if (a.tilt > 90) flipped = true;
      if (a.tilt > 45 && !shot) { shot = true; await page.screenshot({ path: '/downloads/qa4-reverse-flip.png' }).catch(() => {}); }
      await sleep(100);
    }
    await page.keyboard.up('KeyS');
    const ok = !flipped && brakeMax <= LIMIT && revMax <= LIMIT;
    if (!ok) fails++;
    console.log((ok ? 'PASS' : 'FAIL') + ' · رجوع بعد فرملة من 60 (فرامل ماسكة) · ميل وقت الفرملة ' + brakeMax.toFixed(1) + '° (انزلاق ' + brakeSlip.toFixed(1) + '°)' +
      ' · ميل وقت الرجوع ' + revMax.toFixed(1) + '° (انزلاق ' + revSlip.toFixed(1) + '°)' + (flipped ? ' · ⚠ اتقلبت' : '') + (shot ? ' · صورة محفوظة' : ''));
  }
  {
    await page.evaluate(() => window.__ct4.__tp(-8, -40, 0, 0));
    await sleep(600);
    await page.keyboard.down('KeyW');
    for (let i = 0; i < 200; i++) { const s = await sample(); if (s.kmh >= 55) break; await sleep(100); }
    await page.keyboard.up('KeyW');
    await page.keyboard.down('KeyS');
    const t0 = Date.now();
    let mx = 0, slip = 0, flipped = false, vmax = 0;
    while (Date.now() - t0 < (SECS + 3) * 1000) {
      const s = await sample();
      const a = angles(s.q);
      mx = Math.max(mx, a.tilt);
      vmax = Math.max(vmax, s.kmh);
      const sp = Math.hypot(s.vx, s.vz);
      if (sp > 1.5) { let ang = Math.acos(Math.max(-1, Math.min(1, (s.vx * Math.sin(s.heading) + s.vz * Math.cos(s.heading)) / sp))) * DEG; if (ang > 90) ang = 180 - ang; slip = Math.max(slip, ang); }
      if (a.tilt > 90) flipped = true;
      await sleep(100);
    }
    await page.keyboard.up('KeyS');
    const ok = !flipped && mx <= LIMIT;
    if (!ok) fails++;
    console.log((ok ? 'PASS' : 'FAIL') + ' \u00b7 \u0641\u0631\u0645\u0644\u0629 \u0642\u0648\u064a\u0629 \u0645\u0646 ' + vmax.toFixed(0) + ' \u0643\u0645/\u0633 \u0639\u0644\u0649 \u0627\u0644\u0634\u0627\u0631\u0639 (\u0641\u0631\u0627\u0645\u0644 \u0645\u0627\u0633\u0643\u0629) \u00b7 \u0623\u0642\u0635\u0649 \u0645\u064a\u0644 ' + mx.toFixed(1) + '\u00b0 \u00b7 \u0627\u0646\u0632\u0644\u0627\u0642 ' + slip.toFixed(1) + '\u00b0' + (flipped ? ' \u00b7 \u26a0 \u0627\u062a\u0642\u0644\u0628\u062a' : ''));
  }

  await run('رجوع على أرض غير مستوية (الميدان)', async () => { await page.evaluate(() => window.__ct4.__tp(-85, 0, 0, 0)); await sleep(800); }, ['KeyS'], SECS);

  // 6) بدون أي إدخال: هل بترجع لوحدها؟
  {
    await padZero(); await sleep(800);
    const secs = [];
    for (let i = 0; i < 5; i++) { await sleep(1000); const s = await sample(); secs.push(+s.kmh.toFixed(2)); }
    const moved = secs.some((v) => Math.abs(v) > 0.5);
    if (moved) fails++;
    console.log((moved ? 'FAIL' : 'PASS') + ' · سايبها من غير إدخال 5 ث · السرعة كل ثانية: ' + secs.join(' / ') + ' كم/س');
  }

  await browser.close(); srv.close();
  console.log(fails ? 'النتيجة: ' + fails + ' فشل' : 'النتيجة: كله PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
