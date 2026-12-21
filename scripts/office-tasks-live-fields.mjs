#!/usr/bin/env node
/* office-tasks-live-fields — teaches the tasks view the live inventory shape:
   state (doing/blocked) instead of status, note as the blocked reason, and no
   invented open/close dates when the source has none. Run from the repo root
   with OFFICE_PASS set. */
import fs from 'fs'; import crypto from 'crypto';
import { unz, gz, detIv, writeIfChanged } from './office-src-codec.mjs';
const pw = process.env.OFFICE_PASS;
if (!pw) { console.error('OFFICE_PASS is required (office passcode)'); process.exit(1); }
const h0 = fs.readFileSync('office/index.html','utf8');
const SALT = Buffer.from(h0.match(/SALT=B\("([^"]+)"\)/)[1],'base64');
const IV = Buffer.from(h0.match(/IV=B\("([^"]+)"\)/)[1],'base64');
const ITER = Number(h0.match(/ITER=(\d+)/)[1]);
const CT = Buffer.from(h0.match(/CT=B\("([^"]+)"\)/)[1],'base64');
const d = crypto.createDecipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), IV);
d.setAuthTag(CT.subarray(CT.length-16));
let inner = Buffer.concat([d.update(CT.subarray(0,CT.length-16)),d.final()]).toString('utf8');

const A_OLD = "    function st(t) { if (t.closedAt) return 'done'; return t.status === 'blocked' ? 'blocked' : 'doing'; }";
const A_NEW = "    function st(t) { if (t.closedAt) return 'done'; return (t.status || t.state) === 'blocked' ? 'blocked' : 'doing'; }";
const B_OLD = `      var blockedTxt = '';
      if (st(t) === 'blocked') {
        var bb = t.blockedBy || {};
        blockedTxt = '<div class="tfile-blocked">مستنية: ' + esc(bb.what || 'قرار') + ' — من: ' + esc(who(bb.who)) + '</div>';
      }`;
const B_NEW = `      var blockedTxt = '';
      if (st(t) === 'blocked') {
        var bb = t.blockedBy || {};
        var reason = bb.what || t.note || 'قرار';
        var holder = bb.who ? who(bb.who) : '';
        blockedTxt = '<div class="tfile-blocked">مستنية: ' + esc(reason) + (holder ? ' — من: ' + esc(holder) : '') + '</div>';
      } else if (t.note) {
        blockedTxt = '<div class="tfile-note">' + esc(t.note) + '</div>';
      }`;
const C_OLD = `        '<div class="tfile-dates">' +
          (t.createdAt ? '<span>اتفتحت في ' + esc(C.fmtDate(t.createdAt)) + '</span>' : '<span>بدون تاريخ فتح</span>') +
          (t.closedAt ? '<span>· اتقفلت في ' + esc(C.fmtDate(t.closedAt)) + '</span>' : '') +
        '</div>' + blockedTxt + '</div>';`;
const C_NEW = `        ((t.createdAt || t.closedAt) ? '<div class="tfile-dates">' +
          (t.createdAt ? '<span>اتفتحت في ' + esc(C.fmtDate(t.createdAt)) + '</span>' : '') +
          (t.closedAt ? '<span>' + (t.createdAt ? '· ' : '') + 'اتقفلت في ' + esc(C.fmtDate(t.closedAt)) + '</span>' : '') +
        '</div>' : '') + blockedTxt + '</div>';`;
for (const [a,b] of [[A_OLD,A_NEW],[B_OLD,B_NEW],[C_OLD,C_NEW]]) {
  if (inner.split(a).length - 1 !== 1) { console.error('anchor not unique:', a.slice(0,60)); process.exit(1); }
  inner = inner.replace(a,b);
}
const CSS_OLD = '.tfile-sec{margin-bottom:18px;width:100%}';
if (!inner.includes(CSS_OLD)) { console.error('css anchor missing'); process.exit(1); }
inner = inner.replace(CSS_OLD, CSS_OLD + '\n  .tfile-note{font-size:12px;color:#9aa7b4;margin-top:6px}');

const iv2 = detIv(crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), Buffer.from(inner,'utf8'));
const c2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), iv2);
const ct2 = Buffer.concat([c2.update(Buffer.from(inner,'utf8')),c2.final(),c2.getAuthTag()]);
writeIfChanged('office/index.html', h0.replace(/IV=B\("[^"]+"\)/,'IV=B("'+iv2.toString('base64')+'")').replace(/CT=B\("[^"]+"\)/,'CT=B("'+ct2.toString('base64')+'")'));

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

let sw = fs.readFileSync('sw.js','utf8');
sw = sw.replace(/const VERSION = "[^"]+"/, 'const VERSION = "2026-12-12-v74-1"');
fs.writeFileSync('sw.js', sw);
console.log('v74 built');
