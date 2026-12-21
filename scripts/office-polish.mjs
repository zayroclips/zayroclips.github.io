#!/usr/bin/env node
/* polish — ١٣ عيب بصري في المكتب اتصلحوا في نفس النسخة اللي فيها الأقسام.

   القواعد: تباين محايد لشريط القواعد، ناف بار صف واحد بترتيب ثابت، أزرار بشكل واحد،
   أرقام مالية بصيغة واحدة، والأكسنت تلات ألوان بدلالة، والموبايل ٣٩٠ من غير تراكب.
   الاستخدام: node scripts/office-polish.mjs [--dry]
*/
import fs from 'node:fs';
import crypto from 'node:crypto';
import { unz, gz, detIv, writeIfChanged } from './office-src-codec.mjs';

const pw = fs.readFileSync(process.env.OFFICE_PASS_FILE || ((process.env.HOME || '/root') + '/.vault/zayroclips-github-io-office-72c7a4/password'), 'utf8').trim();
const dry = process.argv.includes('--dry');

const shell = fs.readFileSync('office/index.html', 'utf8');
const SALT = Buffer.from(/SALT=B\("([^"]+)"\)/.exec(shell)[1], 'base64');
const IV = Buffer.from(/IV=B\("([^"]+)"\)/.exec(shell)[1], 'base64');
const ITER = Number(/ITER=(\d+)/.exec(shell)[1]);
const CT = Buffer.from(/CT=B\("([^"]+)"\)/.exec(shell)[1], 'base64');
const k = crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256');
const d = crypto.createDecipheriv('aes-256-gcm', k, IV);
d.setAuthTag(CT.subarray(CT.length - 16));
let inner = Buffer.concat([d.update(CT.subarray(0, CT.length - 16)), d.final()]).toString('utf8');
const before = inner;
const log = [];

function rep(from, to, label, expect = 1) {
  const n = inner.split(from).length - 1;
  if (n !== expect) throw new Error(`«${label}» متوقع ${expect} لقيت ${n}`);
  inner = inner.split(from).join(to);
  log.push(label);
}

/* 1) شريط القواعد: شيل علامة التحذير (الأحمر لسه في الـCSS) */
rep('<span class="orb-badge">⚠ قاعدة سارية / Active rule</span>',
    '<span class="orb-badge">قاعدة سارية / Active rule</span>', 'banner icon');

/* 2) «إدارة الأعمال» ← «إدارة المشاريع» + ترجمتها */
rep('data-zo-go="business">إدارة الأعمال</button>', 'data-zo-go="business">إدارة المشاريع</button>', 'business label');
rep('"المشاريع / PROJECTS": "Projects",', '"المشاريع / PROJECTS": "Projects", "إدارة المشاريع": "Manage projects",', 'business label en');

/* 3) الكروت: مفيش رقمين متضاربين في نفس الكارت */
rep("statCard('مهام المشاريع / PROJECT TASKS', c.open, c.total + ' إجمالي المهام', '#ffd166')",
    "statCard('مهام المشاريع / PROJECT TASKS', c.open, 'مفتوحة من ' + c.total + ' على اللوحة', '#ffd166')", 'tasks card note');
rep("statCard('الصافي / NET', 'حسب كل عملة', 'راجع تفاصيل السجلات', '#68e4ed')",
    "statCard('الصافي / NET', netSummary(entries), 'إيراد ناقص مصروف لكل عملة', '#68e4ed')", 'net card value');
rep("['' + m.open, 'OPEN TASKS', m.overdue + ' متأخرة']",
    "['' + m.open, 'OPEN TASKS', 'من ' + m.tasks.length + ' على اللوحة']", 'open kpi note');
rep("[m.productivity + '%', 'PRODUCTIVITY', m.done + ' مهمة مكتملة']",
    "[m.productivity + '%', 'PRODUCTIVITY', m.done + ' من ' + m.tasks.length + ' مقفولة']", 'productivity note');

/* 4) العملات: صيغة واحدة + الصافي رقم */
rep('      var cur = x.currency || currencyFallback;', '      var cur = normCur(x.currency);', 'currency normalize');
rep(`  function moneySummary(entries, type) {
    var values = totalsByCurrency(entries, type);
    return values.length ? values.join(' · ') : money(0, currencyFallback);
  }`,
`  function moneySummary(entries, type) {
    var values = totalsByCurrency(entries, type);
    return values.length ? values.join(' · ') : money(0, currencyFallback);
  }
  function normCur(c) {
    var v = String(c == null || c === '' ? currencyFallback : c).trim().toUpperCase();
    return /^[A-Z]{3}$/.test(v) ? v : currencyFallback;
  }
  function netSummary(entries) {
    var inc = {}, exp = {};
    (entries || []).forEach(function (x) {
      var cur = normCur(x.currency), a = Number(x.amount || 0);
      if (x.type === 'income') inc[cur] = (inc[cur] || 0) + a;
      else if (x.type === 'expense') exp[cur] = (exp[cur] || 0) + a;
    });
    var keys = Object.keys(inc).concat(Object.keys(exp)).filter(function (v, i, arr) { return arr.indexOf(v) === i; }).sort();
    if (!keys.length) return money(0, currencyFallback);
    return keys.map(function (c) { return money((inc[c] || 0) - (exp[c] || 0), c); }).join(' · ');
  }`, 'money helpers');

/* 5) اللوحة: الحالة بتتزامن من البذرة (مفيش رجوع عن «خلص» محليًا) */
rep(`  SEED_TASKS.forEach(function (t) {
    if (!t || !t.id) return;
    if (ids[t.id] || titles[t.title]) return;
    state.tasks.push(t); added++;
  });`,
`  var synced = 0;
  SEED_TASKS.forEach(function (t) {
    if (!t || !t.id) return;
    var cur = null;
    for (var i = 0; i < state.tasks.length; i++) {
      var x = state.tasks[i];
      if (x && (x.id === t.id || (t.title && x.title === t.title))) { cur = x; break; }
    }
    if (!cur) { state.tasks.push(t); added++; return; }
    if (t.status === 'done' && cur.status !== 'done') {
      cur.status = 'done';
      cur.doneAt = cur.doneAt || t.doneAt || new Date().toISOString();
      cur.output = cur.output || t.output || '';
      synced++;
    }
  });`, 'task status sync');
rep(`    if (added) {
      localStorage.setItem(DB, JSON.stringify(state));
      localStorage.setItem(KEY, V);
      if (window.OfficeStore && window.OfficeStore.log) { try { window.OfficeStore.log('اتضافت ' + added + ' مهمة من قائمة المهام على اللوحة'); } catch (e) {} }`,
`    if (added || synced) {
      localStorage.setItem(DB, JSON.stringify(state));
      localStorage.setItem(KEY, V);
      if (window.OfficeStore && window.OfficeStore.log) { try { window.OfficeStore.log('اللوحة اتزامنت: ' + added + ' مهمة جديدة · ' + synced + ' حالة اتظبطت'); } catch (e) {} }`, 'task merge save');

/* 6) الـ3D: الأرضية والحيطان مش لون الخلفية */
rep('0x0B1526, roughness: 0.9, metalness: 0.06 })', '0x16243C, roughness: 0.88, metalness: 0.08 })', 'floor color');

/* 7) طبقة الستايل الأخيرة */
const CSS = `
<style id="zoPolish">
/* شريط القواعد: محايد — الأحمر للمعلومة غلط */
.office-rule-banner{border:1px solid #2b3a4b!important;background:#121821!important;color:#dfe8f2!important}
.office-rule-banner .orb-badge{color:#9db3c9!important;background:#182231!important;border:1px solid #2b3a4b!important}
.office-rule-banner .orb-en,.office-rule-banner .orb-en2{color:#9db3c9!important}
.office-rule-banner .orb-link{color:#00d5ff!important}
.office-rule-banner .rule-item{border-top-color:#243040!important}
.office-rule-banner .orb-rules summary{color:#dfe8f2!important}
/* الهيرو: نص أبيض ومن غير قص عند حد الصندوق */
.hero{background:#111826!important;border-color:#22303f!important;padding:22px 26px!important;overflow:visible!important}
.hero h1{color:#eaf2ff!important;line-height:1.4!important;overflow-wrap:anywhere;padding-inline:2px}
.hero .eyebrow{color:#00d5ff!important}
.hero p{color:#b9c8d8!important}
.hero .rule{background:#0e1520!important;border-color:#22303f!important;color:#c9d6e4!important}
/* الناف بار: صف واحد بترتيب ثابت */
.topbar .tabs{flex-wrap:nowrap!important;overflow-x:auto!important;overflow-y:hidden!important;width:100%!important;order:3!important;align-items:center;scrollbar-width:thin;scrollbar-color:#27364a transparent}
.topbar .tabs>*{flex:0 0 auto!important;white-space:nowrap}
.topbar .tabs::-webkit-scrollbar{height:5px}
.topbar .tabs::-webkit-scrollbar-thumb{background:#27364a;border-radius:4px}
/* الأزرار: شكل واحد */
.btn,.btn-sm,.zo-panel-head .btn,.zo-panel-head .btn-sm,.live-all{background:#182231!important;border:1px solid #27364a!important;border-radius:10px!important;color:#d6e6f5!important;padding:7px 12px!important;font-size:12px!important;font-weight:700!important;box-shadow:none!important}
.btn-primary,.btn-cyan{background:#00d5ff!important;border-color:#00d5ff!important;color:#04121a!important}
.btn:hover,.btn-sm:hover{border-color:#00d5ff!important;color:#fff!important}
/* شريط الأنشطة: «عرض الكل» مش فوق الاسم */
.live-strip{display:flex!important;align-items:center!important;gap:8px!important;flex-wrap:wrap!important}
.live-strip .live-ticker{flex:1 1 160px!important;min-width:0!important;overflow:hidden;text-overflow:ellipsis}
.live-strip .live-all{position:static!important;flex:0 0 auto!important;margin-inline-start:auto!important}
/* المالية: صيغة واحدة ونفس الجهة */
.zo-finance-snapshot>div{text-align:start!important}
.zo-finance-snapshot small,.zo-finance-snapshot b{text-align:start!important}
.zo-finance-snapshot b{direction:ltr;unicode-bidi:isolate}
/* أكسنت تلات ألوان بدلالة */
.zo-stats .zo-stat{--zo-accent:#00d5ff!important}
.zo-stats .zo-stat:nth-child(3),.zo-stats .zo-stat:nth-child(4){--zo-accent:#ffb020!important}
/* جداول: زرار التعديل مش فوق النص */
td .btn-sm{margin-inline-start:6px}
td{vertical-align:top}
/* تنقل سريع: مفيش سكرول جوه سكرول على الديسكتوب */
@media (min-width:901px){.quick-nav{max-height:none!important;overflow:visible!important}}
/* موبايل ٣٩٠ */
@media (max-width:900px){
  body{padding-bottom:76px!important}
  .topbar{padding:8px 10px!important;gap:8px!important}
  .brand{max-width:58%!important;gap:8px!important}
  .brand-logo,.brand-fallback{width:34px!important;height:34px!important;box-shadow:none!important}
  .topbar .tabs{margin-top:4px}
  .live-strip{gap:6px!important}
  .live-strip .live-all{order:3;margin-inline-start:0!important}
}
@media (max-width:520px){
  .brand small,.brand-text small{display:none!important}
  .brand{max-width:64%!important}
  .hero{padding:18px 16px!important}
  .hero h1{font-size:22px!important}
}
</style>
`;
if (inner.indexOf('id="zoPolish"') < 0) {
  if (inner.indexOf('</head>') < 0) throw new Error('مفيش </head>');
  inner = inner.replace('</head>', CSS + '</head>');
  log.push('css layer');
}

console.log(JSON.stringify({ dry, changed: inner !== before, applied: log }, null, 1));
if (dry || inner === before) process.exit(0);

const iv2 = detIv(k, Buffer.from(inner, 'utf8'));
const c2 = crypto.createCipheriv('aes-256-gcm', k, iv2);
const ct2 = Buffer.concat([c2.update(Buffer.from(inner, 'utf8')), c2.final(), c2.getAuthTag()]);
writeIfChanged('office/index.html', shell
  .replace(/IV=B\("[^"]+"\)/, 'IV=B("' + iv2.toString('base64') + '")')
  .replace(/CT=B\("[^"]+"\)/, 'CT=B("' + ct2.toString('base64') + '")'));

const env = JSON.parse(fs.readFileSync('office/src.enc', 'utf8'));
const sk = crypto.pbkdf2Sync(pw, Buffer.from(env.salt, 'base64'), env.iter, 32, 'sha256');
const sd = crypto.createDecipheriv('aes-256-gcm', sk, Buffer.from(env.iv, 'base64'));
const sct = Buffer.from(env.ct, 'base64');
sd.setAuthTag(sct.subarray(sct.length - 16));
const B = JSON.parse(unz(Buffer.concat([sd.update(sct.subarray(0, sct.length - 16)), sd.final()])));
B['index.html'] = inner;
const iv3 = detIv(sk, gz(B));
const sc2 = crypto.createCipheriv('aes-256-gcm', sk, iv3);
const sct2 = Buffer.concat([sc2.update(gz(B)), sc2.final(), sc2.getAuthTag()]);
writeIfChanged('office/src.enc', JSON.stringify({ v: env.v, iter: env.iter, salt: env.salt, iv: iv3.toString('base64'), ct: sct2.toString('base64') }));
console.log('polish written');
