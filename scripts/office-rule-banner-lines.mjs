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

const OLD_AR = '<p class="orb-ar">قاعدة المكتب — أي موظف يقعد فاضي من غير مهام لمدة ساعة واحدة: 1) يراجع شغل زمايله في نفس القسم ويتواصل معاهم لو عنده ملاحظات. 2) يعمل مراجعة تالتة شاملة للمهام اللي هو عملها. 3) أي خطأ يصلحه من نفسه فورًا بدون الرجوع لأي حد.</p>';
const NEW_AR = '<p class="orb-ar">قاعدة المكتب — أي موظف يقعد فاضي من غير مهام لمدة ساعة واحدة:</p>\n      <div class="orb-li orb-ar">1) يراجع شغل زمايله في نفس القسم ويتواصل معاهم لو عنده ملاحظات.</div>\n      <div class="orb-li orb-ar">2) يعمل مراجعة تالتة شاملة للمهام اللي هو عملها.</div>\n      <div class="orb-li orb-ar">3) أي خطأ يصلحه من نفسه فورًا بدون الرجوع لأي حد.</div>';
const OLD_EN = '<p class="orb-en" dir="ltr">Office rule — any employee idle with no tasks for one hour: 1) reviews their teammates\' work in the same department and contacts them with notes. 2) does a third, full review of their own tasks. 3) fixes any error themselves immediately, without asking anyone.</p>';
const NEW_EN = '<p class="orb-en" dir="ltr">Office rule — any employee idle with no tasks for one hour:</p>\n      <div class="orb-li orb-en2" dir="ltr">1) reviews their teammates\' work in the same department and contacts them with notes.</div>\n      <div class="orb-li orb-en2" dir="ltr">2) does a third, full review of their own tasks.</div>\n      <div class="orb-li orb-en2" dir="ltr">3) fixes any error themselves immediately, without asking anyone.</div>';
for (const [a,b] of [[OLD_AR,NEW_AR],[OLD_EN,NEW_EN]]) { if (inner.split(a).length-1 !== 1) { console.log('anchor bad:', a.slice(0,40)); process.exit(1); } inner = inner.replace(a,b); }
const OLDCSS = '.office-rule-banner p{margin:0}';
const NEWCSS = '.office-rule-banner p{margin:0}\n  .office-rule-banner .orb-li{margin:4px 0 0;padding-inline-start:16px;text-indent:-16px}\n  .office-rule-banner .orb-en2{font-size:12px;color:#f3c9c9}';
if (inner.split(OLDCSS).length-1 !== 1) { console.log('css anchor bad'); process.exit(1); }
inner = inner.replace(OLDCSS, NEWCSS);
inner = inner.replace('@media (max-width:420px){.office-rule-banner{flex-direction:column;gap:8px;font-size:13px}', '@media (max-width:420px){.office-rule-banner{flex-direction:column;gap:8px;font-size:13px}.office-rule-banner .orb-li{padding-inline-start:14px;text-indent:-14px}');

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
let sw = fs.readFileSync('sw.js','utf8');
sw = sw.replace(/const VERSION = "[^"]+"/, 'const VERSION = "2026-12-12-v68-1"');
fs.writeFileSync('sw.js', sw);
fs.writeFileSync('/tmp/inner_v68.html', inner);
console.log('v68 built');
