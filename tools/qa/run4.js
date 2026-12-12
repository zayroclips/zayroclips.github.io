#!/usr/bin/env node
/* qa4/run4.js — هارنس قياس واختبار Cairo Taxi 4.0
 *
 * بيشغّل الصفحة في Chrome نضيف (بروفايل جديد، كاش مقفول)، يحقن qa4/diag.js،
 * يقيس frame time/draw calls/مثلثات/ذاكرة تكستشر/عربيات/مشاة، يسوق العربية
 * بالكيبورد أو باللمس، وينفّذ 12 اختبار قبول. بيكتب لوج لكل جولة.
 *
 * أمثلة:
 *   node run4.js --url https://zayroclips.github.io/cairo-taxi-4/ --expect-build 4.0.0-a1
 *   node run4.js --url ... --mode mobile --seconds 20
 *   node run4.js --url ... --mode both --diag
 */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const puppeteer = require('puppeteer-core');

const CHECKS = require('./checks4');

const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const HERE = __dirname;
const LOGDIR = path.join(HERE, 'logs');

/* مفتاح بوابة البناء اللايف: لو الرابط مفيهوش k= نضيفه من qa4/gate.txt
 * (البوابة بتخلي المشهد ما يجهزش خالص، فالهارنس لازم يفتحها) */
function withGate(u) {
  if (!u || /[?&]k=/.test(u)) return u;
  try {
    const key = fs.readFileSync(path.join(HERE, 'gate.txt'), 'utf8').trim();
    if (!key) return u;
    return u + (u.indexOf('?') >= 0 ? '&' : '?') + 'k=' + key;
  } catch (e) { return u; }
}

/* ---------- أدوات ---------- */
function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  if (i < 0) return def;
  const v = process.argv[i + 1];
  return v && !v.startsWith('--') ? v : true;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function pad(n) { return String(n).padStart(2, '0'); }
function stamp(d) {
  d = d || new Date();
  return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
}
function hhmmss(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ktx2': 'image/ktx2', '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2'
};

function serve(dir) {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    const f = path.join(dir, p);
    if (!f.startsWith(path.resolve(dir))) { res.writeHead(403); return res.end('no'); }
    fs.readFile(f, (err, buf) => {
      if (err) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(buf);
    });
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

/* ---------- قياس ---------- */
function dcStats(samples, from, to) {
  let max = null, sum = 0, n = 0;
  const end = to == null ? samples.length : to;
  for (let i = from || 0; i < end; i++) {
    const v = samples[i] && samples[i].draw_calls;
    if (v == null || !isFinite(v)) continue;
    if (max == null || v > max) max = v;
    sum += v; n++;
  }
  return { avg: n ? Math.round(sum / n) : null, max: max, n: n };
}

async function vehicle(page) {
  return page.evaluate(() => (window.__diag ? window.__diag.vehicle() : null)).catch(() => null);
}

function startSampler(page, sink, everyMs) {
  let alive = true;
  const loop = (async () => {
    while (alive) {
      try {
        const row = await page.evaluate(() => (window.__diag ? window.__diag.sample() : null));
        if (row) sink.push(row);
      } catch (e) { /* الصفحة اتقفلت */ }
      await sleep(everyMs);
    }
  })();
  return async () => { alive = false; await loop.catch(() => {}); };
}

async function layoutProbe(page) {
  return page.evaluate(() => {
    const vw = window.innerWidth, vh = window.innerHeight;
    const out = { viewport: { w: vw, h: vh, dpr: window.devicePixelRatio }, scrollW: document.documentElement.scrollWidth, items: [], overlaps: [], outside: [] };
    const all = Array.from(document.querySelectorAll('body *'));
    const inFixed = (e) => {
      let p = e.parentElement;
      while (p && p !== document.body) {
        const ps = getComputedStyle(p);
        if (ps.position === 'fixed' || ps.position === 'absolute') return true;
        p = p.parentElement;
      }
      return false;
    };
    const cands = all.filter((e) => {
      if (e.hasAttribute('data-diag')) return false;
      const tag = e.tagName;
      if (tag === 'CANVAS' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'HEAD') return false;
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
      if (cs.pointerEvents === 'none' && !e.hasAttribute('data-control')) return false;
      const r = e.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) return false;
      if (r.right < 0 || r.bottom < 0) return false;
      const positioned = cs.position === 'fixed' || cs.position === 'absolute' || cs.position === 'sticky';
      const interactive = e.hasAttribute('data-control') || tag === 'BUTTON' || tag === 'INPUT' || tag === 'A';
      const leafText = e.children.length === 0 && (e.textContent || '').trim().length > 0;
      return positioned || inFixed(e) || interactive || leafText;
    });
    const label = (e) => (e.id ? '#' + e.id : e.getAttribute('data-control') || e.className || e.tagName).toString().slice(0, 28);
    const rects = cands.map((e) => ({ e, r: e.getBoundingClientRect(), name: label(e) }));
    for (const it of rects) {
      out.items.push({ name: it.name, x: Math.round(it.r.x), y: Math.round(it.r.y), w: Math.round(it.r.width), h: Math.round(it.r.height) });
      if (it.r.left < -2 || it.r.top < -2 || it.r.right > vw + 2 || it.r.bottom > vh + 2) out.outside.push(it.name);
    }
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const A = rects[i], B = rects[j];
        if (A.e.contains(B.e) || B.e.contains(A.e)) continue;
        const ox = Math.max(0, Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left));
        const oy = Math.max(0, Math.min(A.r.bottom, B.r.bottom) - Math.max(A.r.top, B.r.top));
        if (ox * oy > 4) out.overlaps.push({ a: A.name, b: B.name, px: Math.round(ox * oy) });
      }
    }
    return out;
  }).catch(() => null);
}

async function touchProbe(page) {
  return page.evaluate(() => {
    let els = Array.from(document.querySelectorAll('[data-control], [data-touch]'));
    if (!els.length) els = Array.from(document.querySelectorAll('button, .touch-btn, [id^="btn-"]'));
    els = els.filter((e) => {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    return els.map((e) => {
      const r = e.getBoundingClientRect();
      return {
        name: e.getAttribute('data-control') || e.id || (e.className || e.tagName).toString().slice(0, 24),
        w: Math.round(r.width), h: Math.round(r.height),
        x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2)
      };
    });
  }).catch(() => []);
}

/* من b95 سقف خطوة الفيزيا بقى 0.25 ث (كان 0.05)، فالفريم البطيء بيمشي لحد ثانية محاكاة.
   نوافذ الوقت الحقيقي بقت بلا معنى: بنسوق لحد سرعة مستهدفة بدل مدة زمنية. */
async function driveTo(page, keys, targetKmh, maxMs) {
  for (const k of keys) await page.keyboard.down(k);
  const t0 = Date.now();
  let v = null;
  while (Date.now() - t0 < (maxMs || 25000)) {
    v = await vehicle(page);
    if (v && v.speed_kmh != null && v.speed_kmh >= targetKmh) break;
    await sleep(150);
  }
  for (const k of keys) await page.keyboard.up(k);
  return v;
}
/* اللوبي (b114+): بيقفل بضغطة على «ادخل المدينة» زي اللاعب بالظبط قبل أي قياس */
/* b177+: شاشة التعريف بتغطي اللوبي لحد ما «ابدأ» تتضغط */
async function dismissIntro(page) {
  const slp = ms => new Promise(r => setTimeout(r, ms));
  for (let k = 0; k < 3; k++) {
    const info = await page.evaluate(() => {
      const el = document.querySelector('#intro');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (!r.width || r.height < 5) return null;
      const b = el.querySelector('button');
      if (!b) return { x: null, y: null, label: '' };
      const br = b.getBoundingClientRect();
      return { x: Math.round(br.x + br.width / 2), y: Math.round(br.y + br.height / 2), label: (b.textContent || '').trim() };
    }).catch(() => null);
    if (!info) return { seen: false, clicks: k };
    if (info.x == null) return { seen: true, noButton: true };
    await page.mouse.click(info.x, info.y);
    await slp(700);
    const still = await page.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return false; const r = el.getBoundingClientRect(); return !!(r.width && r.height > 5); }).catch(() => false);
    if (!still) return { seen: true, clicks: k + 1, label: info.label };
  }
  return { seen: true, clicks: 3, stuck: true };
}

async function dismissLobby(page, client, isMobile) {
  const info = await page.evaluate(() => {
    try {
      const L = window.__ct4 && window.__ct4.lobby ? window.__ct4.lobby() : null;
      if (!L) return { present: false };
      if (!L.open) return { present: true, wasOpen: false, panel: !!L.panel };
      const b = document.querySelector('#lobby [data-mode="play"]') || document.querySelector('#lobby [data-mode="ride"]');
      const el = document.getElementById('lobby');
      if (!b) return { present: true, wasOpen: true, button: null, hidden: el ? !!el.hidden : null };
      const r = b.getBoundingClientRect();
      return {
        present: true, wasOpen: true, label: (b.textContent || '').trim().slice(0, 30), mode: b.getAttribute('data-mode'),
        x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width), h: Math.round(r.height),
        pausedWhileOpen: !!(window.__qa && window.__qa.state().paused)
      };
    } catch (e) { return { present: false, err: String(e) }; }
  }).catch((e) => ({ present: false, err: String(e) }));
  if (!info.present || !info.wasOpen || info.x == null) return info;
  const p = [{ x: info.x, y: info.y, radiusX: 6, radiusY: 6, force: 1 }];
  if (isMobile) {
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: p });
    await sleep(60);
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: p });
  } else {
    await page.mouse.click(info.x, info.y);
  }
  for (let i = 0; i < 40; i++) {
    await sleep(150);
    const st = await page.evaluate(() => {
      const L = window.__ct4.lobby ? window.__ct4.lobby() : null;
      const el = document.getElementById('lobby');
      return { open: !!(L && L.open), hidden: el ? !!el.hidden : null, paused: !!(window.__qa && window.__qa.state().paused) };
    }).catch(() => null);
    info.after = st;
    if (st && !st.open) { info.closedAfterTap = true; info.closeMs = i * 150; return info; }
  }
  info.closedAfterTap = false;
  return info;
}

async function touchDriveTo(page, client, pt, targetKmh, maxMs) {
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pt.x, y: pt.y, radiusX: 6, radiusY: 6, force: 1 }] });
  const t0 = Date.now();
  let v = null;
  while (Date.now() - t0 < (maxMs || 25000)) {
    v = await vehicle(page);
    if (v && v.speed_kmh != null && v.speed_kmh >= targetKmh) break;
    await sleep(150);
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  return v;
}

async function touchHold(page, client, pt, ms, minFrames) {
  const frames = () => page.evaluate(() => (window.__diag ? window.__diag.frameCount() : 0)).catch(() => 0);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pt.x, y: pt.y, radiusX: 6, radiusY: 6, force: 1 }] });
  const f0 = await frames();
  const t0 = Date.now();
  while (Date.now() - t0 < ms || ((await frames()) - f0) < (minFrames || 15)) {
    await sleep(120);
    if (Date.now() - t0 > (ms * 8 > 45000 ? 45000 : ms * 8)) break;
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

/* الفرملة: نضغط فرامل لحد ما العربية تقف فعلاً (بسقف 45 ث).
   نافذة الزمن الحقيقي مش كفاية على الرندر البرمجي: الصفحة بترندر ~2 إطار/ث
   واللعبة بتتقدم 0.05 ث محاكاة لكل إطار، فنافذة 3.5 ث حقيقية = ~1.5 ث محاكاة بس.
   القياس المستقل للفرملة في زمن المحاكاة: qa4/brake4.js */
async function brakeKeyToStop(page, ms) {
  await page.keyboard.down('KeyS');
  const t0 = Date.now();
  let stopped = null;
  while (Date.now() - t0 < (ms || 45000)) {
    const v = await vehicle(page);
    if (v && v.speed_kmh != null && v.speed_kmh <= 2.5) { stopped = v; break; }
    await sleep(120);
  }
  await page.keyboard.up('KeyS');   // نسيب الفرامل فورًا عند الوقوف: الفرامل من الثبات بتدخل غيار الرجوع
  await sleep(400);
  return stopped || (await vehicle(page));
}
async function brakeTouchToStop(page, client, pt, ms) {
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pt.x, y: pt.y, radiusX: 6, radiusY: 6, force: 1 }] });
  const t0 = Date.now();
  let stopped = null;
  while (Date.now() - t0 < (ms || 45000)) {
    const v = await vehicle(page);
    if (v && v.speed_kmh != null && v.speed_kmh <= 2.5) { stopped = v; break; }
    await sleep(120);
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(400);
  return stopped || (await vehicle(page));
}

function pickControl(controls, names) {
  for (const n of names) {
    const hit = controls.find((c) => String(c.name).toLowerCase().includes(n));
    if (hit) return hit;
  }
  return null;
}

/* ---------- جولة واحدة ---------- */
async function runOne(opts) {
  const mode = opts.mode;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ct4-' + mode + '-'));
  const isMobile = mode === 'mobile';
  const started = new Date();
  const errors = [];
  const failedRequests = [];
  const samples = [];
  const trace = {};
  let loadMs = null;

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    userDataDir: profile,
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--mute-audio',
      '--window-size=' + (isMobile ? '390,844' : '1440,900')
    ]
  });

  let page, client;
  try {
    page = await browser.newPage();
    const vpArg = opts.viewport ? String(opts.viewport).split('x').map(Number) : null;
    await page.setViewport(isMobile
      ? { width: (vpArg && vpArg[0]) || 390, height: (vpArg && vpArg[1]) || 844, deviceScaleFactor: opts.dpr || 3, isMobile: true, hasTouch: true }
      : { width: (vpArg && vpArg[0]) || 1440, height: (vpArg && vpArg[1]) || 900, deviceScaleFactor: 1 });

    page.on('pageerror', (e) => errors.push({ kind: 'pageerror', msg: String(e && e.message || e) }));
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const t = m.text();
      if (/favicon\.ico/i.test(t)) return;
      /* «Failed to load resource» مالهاش URL في النص — الأصول الناقصة بيقيسها مستمع الردود */
      if (/^Failed to load resource/i.test(t)) return;
      errors.push({ kind: 'console', msg: t });
    });
    page.on('requestfailed', (r) => {
      const u = r.url();
      if (u.startsWith('data:') || /favicon\.ico/i.test(u)) return;
      failedRequests.push({ url: u, status: 'failed', err: (r.failure() && r.failure().errorText) || '' });
    });
    page.on('response', (r) => {
      if (r.status() < 400) return;
      if (/favicon\.ico/i.test(r.url())) return;
      failedRequests.push({ url: r.url(), status: r.status() });
    });

    client = await page.createCDPSession();
    if (isMobile) {
      await client.send('Emulation.setCPUThrottlingRate', { rate: opts.cpuThrottle }).catch(() => {});
    }

    const url = withGate(opts.url);
    const t0 = Date.now();
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    loadMs = Date.now() - t0;

    await page.addScriptTag({ content: fs.readFileSync(path.join(HERE, 'diag.js'), 'utf8') });
    if (opts.diag) await page.addScriptTag({ content: fs.readFileSync(path.join(HERE, 'overlay.js'), 'utf8') });

    /* استنى المشهد */
    let ready = false;
    for (let i = 0; i < 120; i++) {
      ready = await page.evaluate(() => !!(window.__diag && window.__diag.ready())).catch(() => false);
      if (ready) break;
      await sleep(250);
    }
    const readyMs = Date.now() - t0;

    const renderer = await page.evaluate(() => {
      try {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2') || c.getContext('webgl');
        if (!gl) return 'no-webgl';
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        const r = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
        return String(r || '');
      } catch (x) { return ''; }
    }).catch(() => '');
    const softwareGL = /swiftshader|software|llvmpipe|basic render/i.test(renderer) ? renderer : '';

    if (!ready) {
      return finish({ skipped: true, why: 'المشهد ما جهزش في 30 ثانية' });
    }

    if (opts.quality) {
      await page.evaluate((q) => {
        try { if (window.__ct4 && window.__ct4.setQuality) window.__ct4.setQuality(q); } catch (e) {}
      }, opts.quality).catch(() => {});
      await sleep(1200);
    }

    /* لوبي b114+: نقفله بالضغطة الحقيقية قبل أي قياس */
    trace.lobby = await dismissLobby(page, client, isMobile);
    await sleep(400);

    trace.intro = await dismissIntro(page);
    await sleep(500);

    await page.evaluate(() => window.__diag.start());

    /* تسخين */
    const stopWarm = startSampler(page, samples, 250);
    await sleep(opts.warmup);
    await stopWarm();

    /* فحص التخطيط واللمس (موبايل) */
    const layout = isMobile ? await layoutProbe(page) : null;
    let controls = isMobile ? await touchProbe(page) : [];
    let touchInfo = { controls };

    /* القيادة */
    const before = samples.length;
    if (opts.skipDrive) {
      trace.skipped = true;
      const stopS = startSampler(page, samples, 400);
      await sleep(12000);
      await stopS();
      trace.v0 = await vehicle(page);
      const summary0 = await page.evaluate(() => window.__diag.summary());
      const build0 = await page.evaluate(() => window.__diag.build());
      return finish({
        ok: true, build: build0, summary: summary0, samples, errors, failedRequests, loadMs, readyMs,
        softwareGL, renderer, layout, touch: touchInfo, trace, mode, url, started,
        cpuThrottle: isMobile ? opts.cpuThrottle : 1, quality: opts.quality || null, viewport: opts.viewport || null,
        vpLabel: (isMobile ? ((opts.viewport ? opts.viewport.replace('x', '×') : '390×844') + ' DPR' + (opts.dpr || 3) + ' touch')
                           : (opts.viewport ? opts.viewport.replace('x', '×') : '1440×900'))
      });
    }
    trace.drive_start = samples.length;
    trace.v0 = await vehicle(page);
    let brakeFrom = null;

    const driveSampler = startSampler(page, samples, 250);
    if (isMobile && controls.length) {
      const fwd = pickControl(controls, ['forward', 'accel', 'gas', 'up', 'بنزين']);
      const right = pickControl(controls, ['right', 'steer_r', 'يمين']);
      const brk = pickControl(controls, ['brake', 'back', 'down', 'فرامل']);
      if (fwd) {
        trace.v1 = await touchDriveTo(page, client, fwd, 55, 30000);
        touchInfo.speed_after = trace.v1 && trace.v1.speed_kmh;
      }
      if (fwd && right) {
        const f0 = await page.evaluate(() => window.__diag.frameCount()).catch(() => 0);
        await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: fwd.x, y: fwd.y, force: 1 }, { x: right.x, y: right.y, force: 1 }] });
        const t1 = Date.now();
        while (Date.now() - t1 < 2000 || ((await page.evaluate(() => window.__diag.frameCount()).catch(() => 0)) - f0) < 15) {
          await sleep(120);
          if (Date.now() - t1 > 40000) break;
        }
        trace.v2 = await vehicle(page);
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      }
      if (brk) {
        brakeFrom = await vehicle(page);
        trace.v3 = await brakeTouchToStop(page, client, brk, 45000);
      }
      await driveSampler();
    } else {
      const frames = () => page.evaluate(() => (window.__diag ? window.__diag.frameCount() : 0)).catch(() => 0);
      const hold = async (keys, ms, minFrames) => {
        for (const k of keys) await page.keyboard.down(k);
        const f0 = await frames();
        const t0 = Date.now();
        /* على الرندر البرمجي الإطارات بطيئة: نستنى الزمن أو عدد إطارات، الأطول */
        while (Date.now() - t0 < ms || ((await frames()) - f0) < (minFrames || 15)) {
          await sleep(120);
          if (Date.now() - t0 > (ms * 8 > 45000 ? 45000 : ms * 8)) break;
        }
        const v = await vehicle(page);
        for (const k of keys) await page.keyboard.up(k);
        return v;
      };
      trace.v1 = await driveTo(page, ['KeyW'], 55, 30000);
      trace.v2 = await hold(['KeyW', 'KeyD'], 2000, 20);
      brakeFrom = await vehicle(page);
      const brakeStartIdx = samples.length;
      trace.v3 = await brakeKeyToStop(page, 45000);
      await driveSampler();
      trace.brake_idx = [brakeStartIdx, samples.length];
    }

    /* مسافة الفرملة من العيّنات */
    if (brakeFrom && trace.v3 && trace.v3.x != null) {
      let far = 0;
      for (const s of samples) {
        if (s.t < (brakeFrom.t || 0)) continue;
        const dx = s.vx - brakeFrom.x, dz = s.vz - brakeFrom.z;
        const d = Math.sqrt(dx * dx + dz * dz);
        if (d > far) far = d;
      }
      trace.brake_dist_m = +far.toFixed(1);
    }

    /* قياس نهائي 5 ثواني ثابتة */
    const stop2 = startSampler(page, samples, 250);
    await sleep(5000);
    await stop2();

    const summary = await page.evaluate(() => window.__diag.summary());
    const build = await page.evaluate(() => window.__diag.build());
    const idleEnd = trace.drive_start == null ? samples.length : trace.drive_start;
    const dcIdle = dcStats(samples, 0, idleEnd);
    const dcDrive = dcStats(samples, idleEnd, samples.length);

    return finish({
      ok: true, build, summary, samples, errors, failedRequests, loadMs, readyMs,
      softwareGL, renderer, layout, touch: touchInfo, trace, mode, url, started, dcIdle, dcDrive,
      cpuThrottle: isMobile ? opts.cpuThrottle : 1, quality: opts.quality || null, viewport: opts.viewport || null,
      vpLabel: (isMobile ? ((opts.viewport ? opts.viewport.replace('x', '×') : '390×844') + ' DPR' + (opts.dpr || 3) + ' touch')
                         : (opts.viewport ? opts.viewport.replace('x', '×') : '1440×900'))
    });

    async function finish(res) {
      return res;
    }
  } finally {
    try { await browser.close(); } catch (e) {}
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  }
}

/* ---------- تقرير ---------- */
function runChecks(ctx) {
  return CHECKS.map((c) => {
    let r;
    try {
      r = c.run(ctx);
    } catch (e) {
      r = { verdict: 'FAIL', detail: 'خطأ في الاختبار نفسه: ' + String(e && e.message || e) };
    }
    return { id: c.id, title: c.title, verdict: r.verdict, detail: r.detail };
  });
}

const ICON = { PASS: '✔', FAIL: '✘', SKIP: '؟', INFO: '•' };

function render(res, checks) {
  const L = [];
  L.push('Cairo Taxi 4.0 — تقرير جولة');
  L.push('='.repeat(60));
  L.push('الوقت   : ' + hhmmss(res.started) + ' (' + res.started.toLocaleDateString('ar-EG') + ')');
  L.push('الوضع   : ' + res.mode + ' · ' + (res.vpLabel || (res.mode === 'mobile' ? '390×844 touch' : '1440×900')));
  L.push('الرابط  : ' + res.url + (res.quality ? ' · جودة ' + res.quality : '') + (res.viewport ? ' · ' + res.viewport : ''));
  L.push('البناء  : ' + (res.build || 'غير معلن') + (res.expectBuild ? (String(res.build) === String(res.expectBuild) ? ' (مطابق للمتوقع)' : ' (المتوقع ' + res.expectBuild + ')') : ''));
  L.push('التحميل : ' + Math.round(res.loadMs) + 'ms · المشهد جاهز بعد ' + Math.round(res.readyMs) + 'ms');
  L.push('الرندر  : ' + (res.softwareGL ? 'برمجي — ' + res.softwareGL : (res.renderer || 'غير معروف')));
  L.push('');
  const s = res.summary || {};
  L.push('الإطارات: ' + (s.frames || 0) + ' · ' + (s.seconds || 0) + 'ث · fps متوسط ' + (s.fps_avg == null ? '—' : s.fps_avg));
  L.push('frame   : p50 ' + (s.frame_p50 == null ? '—' : s.frame_p50) + ' · p95 ' + (s.frame_p95 == null ? '—' : s.frame_p95) + ' · p99 ' + (s.frame_p99 == null ? '—' : s.frame_p99) + ' · أسوأ ' + (s.frame_worst == null ? '—' : s.frame_worst) + ' ms');
  L.push('jank>50 : ' + (s.jank_over_50ms || 0) + (s.jank_pct == null ? '' : ' (' + s.jank_pct + '%)'));
  const last = s.last || {};
  L.push('draws   : ' + (s.max_draw_calls == null ? 'غير متحقق' : s.max_draw_calls) + ' (أقصى) · متوسط ' + (s.avg_draw_calls == null ? '—' : s.avg_draw_calls) + ' · مثلثات ' + (s.max_triangles == null ? 'غير متحقق' : s.max_triangles));
  L.push('تكستشر  : ' + (last.texture_mb == null ? 'غير متحقق' : last.texture_mb + ' MB'));
  if (res.dcIdle || res.dcDrive) {
    L.push('dc      : واقفة ' + (res.dcIdle && res.dcIdle.avg != null ? res.dcIdle.avg + '/' + res.dcIdle.max : '—') +
      ' · سواقة ' + (res.dcDrive && res.dcDrive.avg != null ? res.dcDrive.avg + '/' + res.dcDrive.max : '—') + ' (متوسط/أقصى)');
  }
  L.push('عربيات  : ' + (last.cars == null ? 'غير متحقق' : last.cars) + ' · مشاة ' + (last.peds == null ? 'غير متحقق' : last.peds) + ' · أجسام ' + (last.phys_bodies == null ? 'غير متحقق' : last.phys_bodies));
  const vehSrc = (res.trace.v1 && res.trace.v1.source) || (res.trace.v0 && res.trace.v0.source) || null;
  L.push('العربية : ' + (vehSrc ? vehSrc + (res.trace.skipped ? ' (واقفة — الجولة متخطية السواقة)' : '') : 'مفيش عقد — الحالة غير متحققة'));
  L.push('');
  L.push('الاختبارات:');
  for (const c of checks) {
    L.push(' ' + (ICON[c.verdict] || '?') + ' ' + c.id.padEnd(16) + c.verdict.padEnd(5) + ' ' + c.detail);
  }
  L.push('');
  L.push('أخطاء الصفحة/الكونسول: ' + (res.errors || []).length);
  (res.errors || []).slice(0, 5).forEach((e) => L.push('  - [' + e.kind + '] ' + String(e.msg).slice(0, 160)));
  L.push('أصول فشلت: ' + (res.failedRequests || []).length);
  (res.failedRequests || []).slice(0, 5).forEach((r) => L.push('  - ' + r.status + ' ' + r.url.slice(0, 140)));
  return L.join('\n');
}

/* ---------- main ---------- */
(async () => {
  const modeArg = String(arg('mode', 'desktop'));
  const urlArg = arg('url', null);
  const dirArg = arg('dir', null);
  const expectBuild = arg('expect-build', null);
  const qaV = process.env.QA_V || arg('v', null);
  const diag = !!arg('diag', false);
  const warmup = Number(arg('warmup', 4000));
  const cpuThrottle = Number(arg('cpu-throttle', 4));
  const outDir = String(arg('out', LOGDIR));
  const viewport = arg('viewport', null);
  const quality = arg('quality', null);
  const dpr = Number(arg('dpr', 0)) || 0;
  const skipDrive = !!arg('skip-drive', false);

  let server = null;
  let base = urlArg;
  if (!base && dirArg) {
    server = await serve(path.resolve(String(dirArg)));
    base = 'http://127.0.0.1:' + server.address().port + '/';
  }
  if (!base) {
    console.error('لازم --url أو --dir');
    process.exit(2);
  }
  if (qaV) base += (base.includes('?') ? '&' : '?') + 'v=' + qaV;

  const modes = modeArg === 'both' ? ['desktop', 'mobile'] : [modeArg];
  fs.mkdirSync(outDir, { recursive: true });
  let anyFail = false;
  const all = [];

  for (const mode of modes) {
    console.log('\n▶ جولة ' + mode + ' على ' + base);
    let res;
    try {
      res = await runOne({ mode, url: base, diag, warmup, cpuThrottle, viewport, quality, dpr, skipDrive });
    } catch (e) {
      res = { skipped: true, why: 'فشل تشغيل المتصفح: ' + String(e && e.message || e), mode, url: base, started: new Date() };
    }

    if (res.skipped) {
      const line = '✘ ' + mode + ' — ' + res.why;
      console.log(line);
      fs.writeFileSync(path.join(outDir, mode + '-' + stamp() + '.log'), line + '\n');
      anyFail = true;
      continue;
    }

    const ctx = Object.assign({}, res, { expectBuild });
    const checks = runChecks(ctx);
    const text = render(ctx, checks);
    console.log(text);

    const ts = stamp(res.started);
    fs.writeFileSync(path.join(outDir, mode + '-' + ts + '.log'), text + '\n');
    fs.writeFileSync(path.join(outDir, mode + '-' + ts + '.json'), JSON.stringify({
      mode, url: res.url, build: res.build, expectBuild, loadMs: res.loadMs, readyMs: res.readyMs,
      softwareGL: res.softwareGL, summary: res.summary, checks, trace: res.trace,
      layout: res.layout, touch: res.touch, errors: res.errors, failedRequests: res.failedRequests,
      samples: res.samples
    }, null, 1));
    console.log('  → السجل: ' + path.join(outDir, mode + '-' + ts + '.log'));

    all.push({ mode, checks, summary: res.summary, build: res.build });
    if (checks.some((c) => c.verdict === 'FAIL')) anyFail = true;
  }

  if (all.length) {
    const md = ['# Cairo Taxi 4.0 — آخر جولات', '', '| الوضع | البناء | PASS | FAIL | SKIP | INFO | p95 | draws | مثلثات |', '|---|---|---|---|---|---|---|---|---|'];
    for (const a of all) {
      const cnt = (v) => a.checks.filter((c) => c.verdict === v).length;
      md.push('| ' + a.mode + ' | ' + (a.build || '—') + ' | ' + cnt('PASS') + ' | ' + cnt('FAIL') + ' | ' + cnt('SKIP') + ' | ' + cnt('INFO') + ' | ' +
        (a.summary.frame_p95 == null ? '—' : a.summary.frame_p95 + 'ms') + ' | ' + (a.summary.max_draw_calls == null ? '—' : a.summary.max_draw_calls) + ' | ' +
        (a.summary.max_triangles == null ? '—' : a.summary.max_triangles) + ' |');
    }
    fs.writeFileSync(path.join(outDir, 'summary.md'), md.join('\n') + '\n');
  }

  if (server) server.close();
  process.exit(anyFail ? 1 : 0);
})();
