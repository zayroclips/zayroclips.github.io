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
const A = inner.indexOf('  function renderTasksFile(host) {');
const B = inner.indexOf('  function renderKanban() {');
if (A < 0 || B < 0 || B < A) { console.log('anchors bad'); process.exit(1); }
const FN = `  function renderTasksFile(host) {
    var f = window.__TASKS_FILE || { tasks: [] };
    var list = (f.tasks || []).slice();
    var DAY = 86400000, now = Date.now();
    function age(t) { if (!t.closedAt) return null; var ts = Date.parse(t.closedAt); return isNaN(ts) ? null : (now - ts); }
    function st(t) { if (t.closedAt) return 'done'; return t.status === 'blocked' ? 'blocked' : 'doing'; }
    function byClosed(a, b) { return String(b.closedAt || '').localeCompare(String(a.closedAt || '')); }
    var doing = list.filter(function (t) { return st(t) === 'doing'; });
    var blocked = list.filter(function (t) { return st(t) === 'blocked'; });
    var doneAll = list.filter(function (t) { return st(t) === 'done'; });
    var recent = doneAll.filter(function (t) { var a = age(t); return a === null || a < 30 * DAY; }).sort(byClosed);
    var achieved = doneAll.filter(function (t) { var a = age(t); return a !== null && a >= 30 * DAY; }).sort(byClosed);
    var orphans = doneAll.filter(function (t) { return !t.closedAt; }).length;
    function who(id) { if (!id) return 'الإدارة'; var p = C.person(id); return p ? p.name : id; }
    function card(t) {
      var p = C.person(t.owner), dp = C.dept(t.dept);
      var blockedTxt = '';
      if (st(t) === 'blocked') {
        var bb = t.blockedBy || {};
        blockedTxt = '<div class="tfile-blocked">مستنية: ' + esc(bb.what || 'قرار') + ' — من: ' + esc(who(bb.who)) + '</div>';
      }
      return '<div class="kcard" style="--dept-color:' + esc(C.deptColor(t.dept)) + '" data-task="' + esc(t.id) + '">' +
        '<h4>' + esc(t.title) + '</h4>' +
        '<div class="kc-meta"><span>' + esc(p ? p.name : (t.owner || 'بدون مسؤول')) + '</span><span>· ' + esc(dp ? dp.name : (t.dept || '—')) + '</span></div>' +
        '<div class="tfile-dates">' +
          (t.createdAt ? '<span>اتفتحت في ' + esc(C.fmtDate(t.createdAt)) + '</span>' : '<span>بدون تاريخ فتح</span>') +
          (t.closedAt ? '<span>· اتقفلت في ' + esc(C.fmtDate(t.closedAt)) + '</span>' : '') +
        '</div>' + blockedTxt + '</div>';
    }
    function section(title, arr) {
      return '<div class="tfile-sec"><h3>' + title + ' <em>' + arr.length + '</em></h3>' +
        (arr.length ? '<div class="tfile-grid">' + arr.map(card).join('') + '</div>' : '<p class="k-empty">مفيش مهام هنا.</p>') + '</div>';
    }
    var achList = achieved.length ? '<ol class="tfile-ach">' + achieved.map(function (t) {
      return '<li><span>' + esc(t.title) + '</span><b>' + esc(C.fmtDate(t.closedAt)) + '</b></li>';
    }).join('') + '</ol>' : '<p class="k-empty">مفيش إنجازات قديمة لسه.</p>';
    host.innerHTML =
      section('قيد التنفيذ', doing) +
      section('متوقفة — مستنية قرار', blocked) +
      '<details class="tfile-done" open><summary>مكتملة <em>' + recent.length + '</em></summary>' +
        (recent.length ? '<div class="tfile-grid">' + recent.map(card).join('') + '</div>' : '<p class="k-empty">مفيش مهام مكتملة.</p>') +
      '</details>' +
      '<details class="tfile-achievements"><summary>قائمة الإنجازات <em>' + achieved.length + '</em> <span class="tfile-total">إجمالي المقفول: ' + doneAll.length + '</span></summary>' + achList + '</details>' +
      (orphans ? '<p class="k-empty" style="color:#ff9bc4">مهام مكتملة من غير تاريخ قفل: ' + orphans + '</p>' : '');
  }
`;
inner = inner.slice(0, A) + FN + inner.slice(B);
inner = inner.replace('  .tfile-done[open] summary{margin-bottom:10px}',
  '  .tfile-done[open] summary{margin-bottom:10px}\n  .tfile-achievements{margin-top:10px;border:1px solid rgba(126,231,135,.25);border-radius:12px;padding:10px 12px}\n  .tfile-achievements summary{cursor:pointer;font-size:14px;color:#fff}\n  .tfile-achievements summary em{font-style:normal;color:#7ee787;font-size:12px;margin-inline-start:6px}\n  .tfile-achievements .tfile-total{font-size:11px;color:#9c95ab;margin-inline-start:8px}\n  .tfile-ach{margin:10px 0 0;padding-inline-start:18px;font-size:12px;color:#cfc8dd}\n  .tfile-ach li{margin-bottom:6px;display:flex;justify-content:space-between;gap:10px}\n  .tfile-ach b{color:#7ee787;font-weight:700;white-space:nowrap}');
if (!inner.includes('tfile-achievements')) { console.log('css insert failed'); process.exit(1); }
const iv2 = detIv(crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), Buffer.from(inner,'utf8'));
const c2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), iv2);
const ct2 = Buffer.concat([c2.update(Buffer.from(inner,'utf8')),c2.final(),c2.getAuthTag()]);
const h = h0.replace(/IV=B\("[^"]+"\)/,'IV=B("'+iv2.toString('base64')+'")').replace(/CT=B\("[^"]+"\)/,'CT=B("'+ct2.toString('base64')+'")');
writeIfChanged('office/index.html', h);
const env = JSON.parse(fs.readFileSync('office/src.enc','utf8'));
const sk = crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256');
const sd = crypto.createDecipheriv('aes-256-gcm',sk,Buffer.from(env.iv,'base64'));
const sct = Buffer.from(env.ct,'base64'); sd.setAuthTag(sct.subarray(sct.length-16));
const B2 = JSON.parse(unz(Buffer.concat([sd.update(sct.subarray(0,sct.length-16)),sd.final()])));
B2['index.html'] = inner;
const iv3 = detIv(crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256'), gz(B2));
const sc2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256'), iv3);
const sct2 = Buffer.concat([sc2.update(gz(B2)),sc2.final(),sc2.getAuthTag()]);
writeIfChanged('office/src.enc', JSON.stringify({v:env.v,iter:env.iter,salt:env.salt,iv:iv3.toString('base64'),ct:sct2.toString('base64')}));
let sw = fs.readFileSync('sw.js','utf8');
sw = sw.replace(/const VERSION = "[^"]+"/, 'const VERSION = "2026-12-12-v66-1"');
fs.writeFileSync('sw.js', sw);
console.log('v66 built | achievements:', inner.includes('قائمة الإنجازات'), '| tasks.json tasks:', JSON.parse(fs.readFileSync('office/tasks.json','utf8')).tasks.length, '| sw', (sw.match(/const VERSION = "([^"]+)"/)||[])[1]);
