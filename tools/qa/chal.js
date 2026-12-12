'use strict';
/* qa4/chal.js — اختبار مكافآت التحديات: الدفع أول مرة بس، وأفضل نتيجة ما تتكتبش بنتيجة أضعف،
 * ومحفظة اللعب الحقيقية (cairo-taxi4.wallet.v1) ما تتلمسش.
 * node qa4/chal.js [expectedBuild] [challengeId]
 */
const https = require('https'), puppeteer = require('puppeteer-core');
const get = (u) => new Promise((res, rej) => https.get(u, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => res(Buffer.concat(c).toString())); }).on('error', rej));
const GAME = 'https://zayroclips.github.io/cairo-taxi/cairo-taxi-4/';
const KEY = 'k4dc15ee044f1e43091abf0d9d0102a2e';
const EXPECT = process.argv[2] || null;
const CHAL = process.argv[3] || 'trial-corniche';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 800 });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await p.goto(GAME + '?k=' + KEY + '&v=ct&qa=1', { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 140; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__qa && window.__qa.chalFinish)).catch(() => 0)) break; }
  await sleep(2000);
  // نزرع محفظة اللعب الحقيقية بقيمة معروفة ونعيد التحميل، عشان نتأكد إن التحديات ما بتلمسهاش
  await p.evaluate(() => { try { localStorage.setItem('cairo-taxi4.wallet.v1', '1943'); } catch (e) { } });
  await p.reload({ waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 140; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__qa && window.__qa.chalFinish)).catch(() => 0)) break; }
  await sleep(1500);
  const out = { build: await p.evaluate(() => window.__ct4.build), challenge: CHAL, steps: [] };
  if (EXPECT && out.build !== EXPECT) { console.log(JSON.stringify({ fail: 'tag', build: out.build })); await b.close(); process.exit(1); }
  const snap = () => p.evaluate(() => {
    const ls = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); } } catch (e) { }
    let st = null; try { st = window.__qa.chalState(); } catch (e) { st = 'ERR ' + e; }
    return { money: window.__qa.state().money, chalState: st, ls, walletKey: ls['cairo-taxi4.wallet.v1'] ?? null, chalKey: ls['cairo-taxi4.chal.v1'] ?? null };
  });
  // ابدأ التحدي من شاشة التحديات (اللوبي ← تحديات ← صف التحدي)
  // اقفل شاشة التعريف لو ظهرت (b177+)
  for (let ii = 0; ii < 2; ii++) {
    const intro = await p.evaluate(() => { const el = document.querySelector('#intro'); if (!el) return null; const r = el.getBoundingClientRect(); if (!r.width) return null; const b = el.querySelector('button'); if (!b) return null; const br = b.getBoundingClientRect(); return { x: Math.round(br.x + br.width / 2), y: Math.round(br.y + br.height / 2), label: (b.textContent || '').trim() }; }).catch(() => null);
    if (!intro) break;
    await p.mouse.click(intro.x, intro.y); await sleep(700);
  }
  await p.evaluate(() => { try { window.__ct4.lobbyOpen(); } catch (e) { } }); await sleep(600);
  const cbtn = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="chals"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), vis: r.width > 0 }; });
  if (cbtn && cbtn.vis) await p.mouse.click(cbtn.x, cbtn.y);
  await sleep(1200);
  const rows = await p.evaluate(() => Array.from(document.querySelectorAll('#chals .clist > *')).map((n) => { const r = n.getBoundingClientRect(); return { t: (n.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), vis: r.width > 0 }; }));
  out.rows = rows;
  const idx = Math.max(0, rows.findIndex((r) => r.t.indexOf('الكورنيش') >= 0));
  if (rows[idx] && rows[idx].vis) await p.mouse.click(rows[idx].x, rows[idx].y);
  let started = null;
  for (let i = 0; i < 30; i++) { await sleep(500); started = await p.evaluate(() => { try { return window.__qa.chalState(); } catch (e) { return null; } }); if (started && started.active) break; }
  out.started = started;
  out.start = await snap();
  const finish = (arg) => p.evaluate((id, a) => { try { return window.__qa.chalFinish(id, a); } catch (e) { return 'ERR ' + String(e); } }, CHAL, arg);
  const startChal = async () => {
    await p.evaluate(() => { try { window.__ct4.lobbyOpen(); } catch (e) { } }); await sleep(500);
    const cb = await p.evaluate(() => { const el = document.querySelector('#lobby [data-mode="chals"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), vis: r.width > 0 }; });
    if (cb && cb.vis) await p.mouse.click(cb.x, cb.y);
    await sleep(900);
    const rr = await p.evaluate(() => Array.from(document.querySelectorAll('#chals .clist > *')).map((n) => { const r = n.getBoundingClientRect(); return { t: (n.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), vis: r.width > 0 }; }));
    const ii = Math.max(0, rr.findIndex((r) => r.t.indexOf('الكورنيش') >= 0));
    if (rr[ii] && rr[ii].vis) await p.mouse.click(rr[ii].x, rr[ii].y);
    for (let i = 0; i < 30; i++) { await sleep(400); const st = await p.evaluate(() => { try { return window.__qa.chalState(); } catch (e) { return null; } }); if (st && st.active) return st; }
    return null;
  };
  // 0) ترحيل سيف قديم: أفضل نتيجة موجودة بدون علامة دفع → لازم تتحسب مدفوعة
  await p.evaluate(() => { try { localStorage.setItem('ct4.qa.cairo-taxi4.chal.v1', JSON.stringify({ 'trial-corniche': { seconds: 50 } })); } catch (e) { } });
  await p.reload({ waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 140; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__qa && window.__qa.chalFinish)).catch(() => 0)) break; }
  await sleep(1500);
  out.migrationStart = await snap();
  out.startedMigration = await startChal();
  out.migrationFinish = await finish({ seconds: 45, score: 500 });
  out.afterMigration = await snap();
  // نرجّع الحالة نظيفة للاختبارات الأساسية
  await p.evaluate(() => { try { window.__qa.chalReset && window.__qa.chalReset('trial-corniche'); localStorage.removeItem('ct4.qa.cairo-taxi4.wallet.v1'); localStorage.removeItem('ct4.qa.cairo-taxi4.chal.v1'); } catch (e) { } });
  await p.reload({ waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 140; i++) { await sleep(500); if (await p.evaluate(() => !!(window.__ct4 && window.__qa && window.__qa.chalFinish)).catch(() => 0)) break; }
  await sleep(1500);
  // 1) نتيجة أولى
  out.started1 = await startChal();
  const r1 = await finish({ seconds: 50.2, score: 700 });
  out.steps.push({ step: 'first', arg: { seconds: 50.2, score: 700 }, ret: r1, after: await snap() });
  // 2) نفس التحدي تاني بنتيجة أضعف
  out.started2 = await startChal();
  const r2 = await finish({ seconds: 80, score: 300 });
  out.steps.push({ step: 'repeat_weaker', arg: { seconds: 80, score: 300 }, ret: r2, after: await snap() });
  // 3) نفس التحدي تاني بنتيجة أقوى
  out.started3 = await startChal();
  const r3 = await finish({ seconds: 40, score: 1200 });
  out.steps.push({ step: 'repeat_better', arg: { seconds: 40, score: 1200 }, ret: r3, after: await snap() });
  out.errs = errs;
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
