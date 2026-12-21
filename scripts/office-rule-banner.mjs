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
if (inner.includes('office-rule-banner')) { console.log('banner already present'); process.exit(0); }
const AR = 'قاعدة المكتب — أي موظف يقعد فاضي من غير مهام لمدة ساعة واحدة: 1) يراجع شغل زمايله في نفس القسم ويتواصل معاهم لو عنده ملاحظات. 2) يعمل مراجعة تالتة شاملة للمهام اللي هو عملها. 3) أي خطأ يصلحه من نفسه فورًا بدون الرجوع لأي حد.';
const EN = 'Office rule — any employee idle with no tasks for one hour: 1) reviews their teammates\' work in the same department and contacts them with notes. 2) does a third, full review of their own tasks. 3) fixes any error themselves immediately, without asking anyone.';
const BLOCK = `  <style>
  .office-rule-banner{display:flex;align-items:flex-start;gap:10px;margin:0 0 12px;padding:12px 14px;border:3px solid #ff6b6b;border-radius:14px;background:linear-gradient(90deg,#1b1113,#12121b);font-family:Cairo,"DM Sans",sans-serif;font-size:13.5px;line-height:1.65;color:#ffe9e9}
  .office-rule-banner .orb-badge{flex:0 0 auto;font-size:11px;font-weight:700;color:#ff6b6b;background:#ff6b6b22;border:1px solid #ff6b6b55;border-radius:999px;padding:3px 9px;white-space:nowrap}
  .office-rule-banner .orb-body{flex:1 1 auto;min-width:0}
  .office-rule-banner p{margin:0}
  .office-rule-banner .orb-en{margin-top:6px;font-size:12px;color:#f3c9c9;direction:ltr;text-align:left}
  @media (max-width:420px){.office-rule-banner{flex-direction:column;gap:8px;font-size:13px}.office-rule-banner .orb-badge{align-self:flex-start;font-size:11px}.office-rule-banner .orb-en{font-size:11.5px}}
  </style>
  <div class="office-rule-banner" role="note" aria-label="قاعدة المكتب / Office rule">
    <span class="orb-badge">⚠ قاعدة سارية / Active rule</span>
    <div class="orb-body">
      <p class="orb-ar">${AR}</p>
      <p class="orb-en" dir="ltr">${EN}</p>
    </div>
  </div>
`;
const MARK = '  <main class="main">\n';
if (inner.split(MARK).length - 1 !== 1) { console.log('main marker count bad'); process.exit(1); }
inner = inner.replace(MARK, MARK + BLOCK);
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
sw = sw.replace(/const VERSION = "[^"]+"/, 'const VERSION = "2026-12-12-v64-1"');
fs.writeFileSync('sw.js', sw);
console.log('banner inserted | inner', inner.length, '| sw', (sw.match(/const VERSION = "([^"]+)"/)||[])[1]);
