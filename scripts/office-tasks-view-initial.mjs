import fs from 'fs'; import crypto from 'crypto';
import { unz, gz, detIv, writeIfChanged } from './office-src-codec.mjs';
const pw = process.env.OFFICE_PASS;
if (!pw) { console.error('OFFICE_PASS is required (office passcode)'); process.exit(1); }
const h0 = fs.readFileSync('office/index.html','utf8');
const SALT = Buffer.from(h0.match(/SALT=B\("([^"]+)"\)/)[1],'base64');
const IV = Buffer.from(h0.match(/IV=B\("([^"]+)"\)/)[1],'base64');
const ITER = Number(h0.match(/ITER=(\d+)/)[1]);
const CT = Buffer.from(h0.match(/CT=B\("([^"]+)"\)/)[1],'base64');
const k = crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256');
const d = crypto.createDecipheriv('aes-256-gcm',k,IV); d.setAuthTag(CT.subarray(CT.length-16));
let inner = Buffer.concat([d.update(CT.subarray(0,CT.length-16)),d.final()]).toString('utf8');
if (!inner.includes('office-rule-banner')) { console.log('banner missing — wrong base'); process.exit(1); }
if (inner.includes('renderTasksFile')) { console.log('already patched'); process.exit(0); }

const OLD = `  function renderKanban() {
    var host = document.getElementById('kanban');
    if (!host) return;`;
const NEW = `  function renderTasksFile(host) {
    var f = window.__TASKS_FILE || { tasks: [] };
    var list = (f.tasks || []).slice();
    function closed(t) { return !!(t.closedAt); }
    function st(t) { return closed(t) ? 'done' : (t.status === 'blocked' ? 'blocked' : 'doing'); }
    var doing = list.filter(function (t) { return st(t) === 'doing'; });
    var blocked = list.filter(function (t) { return st(t) === 'blocked'; });
    var done = list.filter(function (t) { return st(t) === 'done'; }).sort(function (a, b) {
      return String(b.closedAt || '').localeCompare(String(a.closedAt || ''));
    });
    var orphans = list.filter(function (t) { return t.status === 'done' && !t.closedAt; }).length;
    function card(t) {
      var p = C.person(t.owner), dp = C.dept(t.dept);
      var blockedTxt = '';
      if (st(t) === 'blocked') {
        var bb = t.blockedBy || {};
        blockedTxt = '<div class="tfile-blocked">مستنية: ' + esc(bb.what || 'قرار') + ' — من: ' + esc(bb.who || 'الإدارة') + '</div>';
      }
      return '<div class="kcard" style="--dept-color:' + esc(C.deptColor(t.dept)) + '" data-task="' + esc(t.id) + '">' +
        '<h4>' + esc(t.title) + '</h4>' +
        '<div class="kc-meta">' +
          '<span>' + esc(p ? p.name : (t.owner || 'بدون مسؤول')) + '</span>' +
          '<span>· ' + esc(dp ? dp.name : (t.dept || '—')) + '</span>' +
        '</div>' +
        '<div class="tfile-dates">' +
          (t.createdAt ? '<span>اتفتحت في ' + esc(C.fmtDate(t.createdAt)) + '</span>' : '<span>بدون تاريخ فتح</span>') +
          (closed(t) ? '<span>· اتقفلت في ' + esc(C.fmtDate(t.closedAt)) + '</span>' : '') +
        '</div>' +
        blockedTxt +
        '</div>';
    }
    function section(title, arr, extra) {
      return '<div class="tfile-sec"><h3>' + title + ' <em>' + arr.length + '</em>' + (extra || '') + '</h3>' +
        (arr.length ? '<div class="tfile-grid">' + arr.map(card).join('') + '</div>' : '<p class="k-empty">مفيش مهام هنا.</p>') + '</div>';
    }
    host.innerHTML =
      section('قيد التنفيذ', doing) +
      section('متوقفة — مستنية قرار', blocked) +
      '<details class="tfile-done"><summary>مكتملة <em>' + done.length + '</em></summary>' +
        (done.length ? '<div class="tfile-grid">' + done.map(card).join('') + '</div>' : '<p class="k-empty">مفيش مهام مكتملة.</p>') +
      '</details>' +
      (orphans ? '<p class="k-empty" style="color:#ff9bc4">مهام مكتملة من غير تاريخ قفل: ' + orphans + '</p>' : '');
  }
  function renderKanban() {
    var host = document.getElementById('kanban');
    if (!host) return;
    if (!window.__TASKS_FILE && !window.__TASKS_TRY) {
      window.__TASKS_TRY = 1;
      fetch('tasks.json?t=' + Date.now()).then(function (r) { return r.json(); }).then(function (j) {
        window.__TASKS_FILE = j; renderKanban();
      }).catch(function () {});
    }
    if (window.__TASKS_FILE) { renderTasksFile(host); return; }`;
if (inner.split(OLD).length - 1 !== 1) { console.log('renderKanban anchor count bad'); process.exit(1); }
inner = inner.replace(OLD, NEW);
// styles for the new task view
const CSS = `  <style>
  .tfile-sec{margin-bottom:18px}
  .tfile-sec h3{margin:0 0 10px;font-size:15px;color:#fff}
  .tfile-sec h3 em{font-style:normal;color:#ff6b6b;font-size:12px;margin-inline-start:6px}
  .tfile-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}
  .tfile-dates{margin-top:6px;font-size:11px;color:#9c95ab;display:flex;gap:6px;flex-wrap:wrap}
  .tfile-blocked{margin-top:8px;font-size:11.5px;color:#ffd0a8;background:rgba(255,168,90,.1);border:1px solid rgba(255,168,90,.3);border-radius:9px;padding:6px 8px}
  .tfile-done{margin-top:8px;border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:10px 12px}
  .tfile-done summary{cursor:pointer;font-size:14px;color:#fff}
  .tfile-done summary em{font-style:normal;color:#7ee787;font-size:12px;margin-inline-start:6px}
  .tfile-done[open] summary{margin-bottom:10px}
  @media (max-width:420px){.tfile-grid{grid-template-columns:1fr}}
  </style>
`;
inner = inner.replace('</head>', CSS + '</head>');
const iv2 = detIv(crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), Buffer.from(inner,'utf8'));
const c2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), iv2);
const ct2 = Buffer.concat([c2.update(Buffer.from(inner,'utf8')),c2.final(),c2.getAuthTag()]);
const h = h0.replace(/IV=B\("[^"]+"\)/,'IV=B("'+iv2.toString('base64')+'")').replace(/CT=B\("[^"]+"\)/,'CT=B("'+ct2.toString('base64')+'")');
writeIfChanged('office/index.html', h);
const env = JSON.parse(fs.readFileSync('office/src.enc','utf8'));
const sk = crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256');
const sd = crypto.createDecipheriv('aes-256-gcm',sk,Buffer.from(env.iv,'base64'));
const sct = Buffer.from(env.ct,'base64'); sd.setAuthTag(sct.subarray(sct.length-16));
const B = JSON.parse(unz(Buffer.concat([sd.update(sct.subarray(0,sct.length-16)),sd.final()])));
B['index.html'] = inner;
const iv3 = detIv(crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256'), gz(B));
const sc2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256'), iv3);
const sct2 = Buffer.concat([sc2.update(gz(B)),sc2.final(),sc2.getAuthTag()]);
writeIfChanged('office/src.enc', JSON.stringify({v:env.v,iter:env.iter,salt:env.salt,iv:iv3.toString('base64'),ct:sct2.toString('base64')}));
// single-status tasks.json
const db = JSON.parse(fs.readFileSync('/tmp/db_now.json','utf8'));
const out = { generatedAt: new Date().toISOString(), source: 'office/office-db.enc export — no task state was changed', tasks: (db.tasks||[]).map(t => {
  const closedAt = t.status === 'done' ? (t.doneAt || null) : null;
  return { id: t.id, title: t.title, dept: t.dept, owner: t.owner, project: t.project || null,
    status: closedAt ? 'done' : 'doing', createdAt: t.createdAt || null, closedAt: closedAt, blockedBy: null };
}) };
fs.writeFileSync('office/tasks.json', JSON.stringify(out, null, 2) + '\n');
let sw = fs.readFileSync('sw.js','utf8');
sw = sw.replace(/const VERSION = "[^"]+"/, 'const VERSION = "2026-12-12-v65-1"');
fs.writeFileSync('sw.js', sw);
const st = {}; out.tasks.forEach(t=>{st[t.status]=(st[t.status]||0)+1;});
console.log('v65 built | tasks', out.tasks.length, JSON.stringify(st), '| orphans', out.tasks.filter(t=>t.status==='done'&&!t.closedAt).length);
