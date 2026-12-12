'use strict';
/* qa4/drag.js — سحب التوجيه باللمس الحقيقي (CDP touch) على قماش اللعبة #game
 *
 * بيسحب إصبع من منتصف الشاشة يمين وشمال، ويقيس:
 *   - إشارة التوجيه (__ct4.input().steer) عند كل خطوة، وعند الإفلات (لازم ترجع 0)
 *   - الإزاحة الموقّعة على محور يمين الكاميرا (يمين موجب / شمال سالب)
 *   - تغيّر الاتجاه بالدرجات، والسرعة في نافذة القياس
 * ويسجّل أحداث المؤشر اللي وصلت فعلًا للصفحة (pointerdown/move/up/cancel).
 *
 * node qa4/drag.js [expectedBuild]
 * ملاحظة: البناء لازم يطابق version.json و md5 الحي قبل أي رقم.
 */
const fs = require('fs'), path = require('path'), https = require('https'), crypto = require('crypto');
const puppeteer = require('puppeteer-core');
const { bundleName, readBuild } = require('./build-source');

const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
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
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const errs = []; const failed = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  page.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url().slice(-60)); });
  const client = await page.target().createCDPSession();

  await page.goto(GAME + '?k=' + KEY + '&v=ct&qa=1', { waitUntil: 'domcontentloaded' });
  let ok = false;
  for (let i = 0; i < 120; i++) { await sleep(500); ok = await page.evaluate(() => !!(window.__ct4 && window.__qa && window.__ct4.input)).catch(() => false); if (ok) break; }
  if (!ok) { console.log(JSON.stringify({ fail: 'no qa', build, md5, errs, failed })); await browser.close(); process.exit(1); }

  // تسجيل أحداث المؤشر اللي توصل للقماش فعلًا
  await page.evaluate(() => {
    window.__ptr = [];
    const g = document.getElementById('game');
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) {
      g.addEventListener(t, (e) => window.__ptr.push({ t: e.type, pt: e.pointerType, id: e.pointerId, x: Math.round(e.clientX), y: Math.round(e.clientY) }), true);
    }
    window.__ct4.pad && window.__ct4.pad(false);
  });

  await sleep(2000); // استنى شاشة البوت تختفي قبل أي قياس
  // نقطة على القماش في نص الشاشة (مش على زرار HUD)
  const pt = await page.evaluate(() => {
    const c = document.getElementById('game');
    const r = c.getBoundingClientRect();
    const cx = Math.round(r.width / 2);
    for (const f of [0.45, 0.5, 0.55, 0.4, 0.6, 0.35, 0.65]) {
      const yy = Math.round(r.height * f);
      const e = document.elementFromPoint(cx, yy);
      if (e && (e.id === 'game' || e.tagName === 'CANVAS')) return { x: cx, y: yy, hit: e.id || e.tagName, vw: Math.round(r.width), vh: Math.round(r.height) };
    }
    const e = document.elementFromPoint(cx, Math.round(r.height * 0.45));
    return { x: cx, y: Math.round(r.height * 0.45), hit: (e && (e.id || e.tagName)) || 'none', vw: Math.round(r.width), vh: Math.round(r.height) };
  });
  const bgRect = await page.evaluate(() => { const b = document.getElementById('bg'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width), h: Math.round(r.height) }; });

  const readState = () => page.evaluate(() => {
    const v = window.__ct4.vehicle, i = window.__ct4.input();
    const cam = window.__ct4.scene.activeCamera;
    const V = cam.position.constructor;
    const r = cam.getDirection(new V(1, 0, 0));
    const p = v.pos();
    return {
      p: [+p[0].toFixed(3), +p[1].toFixed(3), +p[2].toFixed(3)],
      right: [+r.x.toFixed(4), 0, +r.z.toFixed(4)],
      heading: v.heading(), kmh: +v.speed().toFixed(2),
      steer: +i.steer.toFixed(4), throttle: i.throttle, keys: i.keys
    };
  });

  const stepFrames = (n, dt) => page.evaluate((n, dt) => { window.__qa.step(n, dt || 16.7); }, n, dt);

  async function trial(label, dir, px, opts) {
    opts = opts || {};
    await page.keyboard.up('KeyW').catch(() => { });
    await page.evaluate((usePad) => {
      window.__qa.noRender(true); window.__ptr = [];
      if (usePad && window.__ct4.pad) window.__ct4.pad(true);
    }, !!opts.pad);
    // وقفة نظيفة بسرعة صفر (مفيش تليبورت بسرعة): على طريق أو على ساحة الاختبار الفاضية
    await page.evaluate((usePad) => {
      if (usePad) window.__qa.teleport(500, -60, 0, 0); else window.__qa.teleport(-8, 20, 0, 0);
      window.__qa.step(30, 16.7);
    }, !!opts.pad);
    if (opts.touchGas && bgRect) {
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bgRect.x, y: bgRect.y, id: 1, radiusX: 6, radiusY: 6, force: 1 }] });
    } else {
      await page.keyboard.down('KeyW');
    }
    // تسريع بالبنزين لحد 45 كم/س قبل أي سحب
    const acc = await page.evaluate(() => { let k = 0, n = 0; for (let i = 0; i < 400; i++) { window.__qa.step(1, 16.7); n++; k = window.__ct4.vehicle.speed(); if (k >= 45) break; } return { kmh: +k.toFixed(1), frames: n }; });
    const base = await readState();
    // إصبع على القماش
    const pts = opts.touchGas
      ? [{ x: bgRect.x, y: bgRect.y, id: 1, radiusX: 6, radiusY: 6, force: 1 }, { x: pt.x, y: pt.y, id: 2, radiusX: 6, radiusY: 6, force: 1 }]
      : [{ x: pt.x, y: pt.y, id: 1, radiusX: 6, radiusY: 6, force: 1 }];
    const fid = opts.touchGas ? 2 : 1;
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts });
    await stepFrames(1);
    const afterDown = await readState();
    // سحب تدريجي زي صباع حقيقي
    const moves = [];
    const seq = [0.25, 0.5, 0.75, 1].map((f) => Math.round(px * f));
    for (const dx of seq) {
      const tp = pts.map((p) => (p.id === fid ? Object.assign({}, p, { x: pt.x + dir * dx }) : p));
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp });
      await stepFrames(1);
      const s = await readState();
      moves.push({ dx, steer: s.steer });
    }
    // تثبيت السحب مع البنزين
    const hold = [];
    for (let i = 0; i < 6; i++) { await stepFrames(10); const s = await readState(); hold.push({ i: (i + 1) * 10, kmh: s.kmh, steer: s.steer, p: s.p, heading: +s.heading.toFixed(4) }); }
    const end = await readState();
    // إفلات إصبع السحب فقط (touchEnd في CDP = النقط اللي بتترفع)
    const upPts = [{ x: pt.x + dir * px, y: pt.y, id: fid, radiusX: 6, radiusY: 6, force: 1 }];
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: upPts });
    await stepFrames(1);
    const afterRelease = await readState();
    const afterRelease3 = await (async () => { await stepFrames(3); return readState(); })();
    await stepFrames(30);
    const afterRelease33 = await readState();
    await page.keyboard.up('KeyW').catch(() => { });
    if (opts.touchGas) await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: bgRect.x, y: bgRect.y, id: 1, radiusX: 6, radiusY: 6, force: 1 }] }).catch(() => { });

    const d = [end.p[0] - base.p[0], end.p[2] - base.p[2]];
    const dispCamRight = +(d[0] * base.right[0] + d[1] * base.right[2]).toFixed(3);
    const ptr = await page.evaluate(() => window.__ptr.slice(0, 40));
    const cancels = ptr.filter((e) => e.t === 'pointercancel').length;
    const touchPtrs = ptr.filter((e) => e.pt === 'touch').length;
    return {
      label, dir, px, method: opts.touchGas ? 'touch gas + touch drag' : 'keyboard W + touch drag',
      acc, baseKmh: base.kmh, steerDown: afterDown.steer, moves,
      hold, endKmh: end.kmh, steerAtHold: end.steer,
      steerRelease1: afterRelease.steer, steerRelease4: afterRelease3.steer, steerRelease34: afterRelease33.steer,
      headingDeltaDeg: +(((end.heading - base.heading) * 180) / Math.PI).toFixed(2),
      headingDriftAfterReleaseDeg: +(((afterRelease33.heading - end.heading) * 180) / Math.PI).toFixed(2),
      dispWorld: [+d[0].toFixed(2), +d[1].toFixed(2)],
      dispCamRight, camRight0: base.right,
      ptrCounts: { total: ptr.length, touch: touchPtrs, cancel: cancels, types: ptr.map((e) => e.t + (e.pt === 'touch' ? ':t' : ':' + e.pt) + '#' + e.id + '@' + e.x) }
    };
  }

  const out = { build, md5, viewport: { w: 390, h: 844, dpr: 3, touch: true }, pt, bgRect, runs: [], trialErrors: [] };
  const ALL = [['right40', +1, 40, {}], ['left40', -1, 40, {}], ['right80_full', +1, 80, {}], ['right20_deadzone', +1, 20, {}], ['right40_touchgas', +1, 40, { touchGas: true }]];
  const only = process.argv[3] || null;
  const usePad = process.argv.includes('pad');
  const trials = only ? ALL.filter((t) => t[0] === only) : ALL;
  if (usePad) trials.forEach((t) => { t[3].pad = true; });
  for (const [label, dir, px, opt] of trials) {
    if (opt.touchGas && !bgRect) { out.trialErrors.push({ label, error: 'no #bg' }); continue; }
    try { out.runs.push(await trial(label, dir, px, opt)); }
    catch (e) { out.trialErrors.push({ label, error: String(e && e.message || e), stack: String(e && e.stack || '').split('\n').slice(0, 4) }); }
  }
  out.errs = errs; out.failed = failed;
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
