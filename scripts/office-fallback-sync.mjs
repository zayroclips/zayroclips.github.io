#!/usr/bin/env node
import { detIv, writeIfChanged } from './office-src-codec.mjs';
/* office-fallback-sync — بيحدّث النسخة الاحتياطية الجوّه office/index.html (window.OFFICE_FALLBACK)
   من نفس مصادر اللايف: office/reports.enc وoffice/live.enc.
   السبب: النسخة دي بتتعرض لما الملفات المشفّرة ما توصلش، ولو قدمت الصفحة بتوري أرقام قديمة
   وكأنها حقيقية. بتشتغل بعد التصدير (scripts/office-export.mjs) في نفس الجولة.
   الاستخدام: OFFICE_PASS=… node scripts/office-fallback-sync.mjs   (أو من ملف الباسكود الافتراضي)
*/
import fs from 'node:fs'; import crypto from 'node:crypto'; import zlib from 'node:zlib';
const pw = fs.readFileSync((process.env.OFFICE_PASS_FILE || ((process.env.HOME || '/root') + '/.vault/zayroclips-github-io-office-72c7a4/password')),'utf8').trim();
const shell = fs.readFileSync('office/index.html','utf8');
const SALT=Buffer.from(/SALT=B\("([^"]+)"\)/.exec(shell)[1],'base64');
const ITER=Number(/ITER=(\d+)/.exec(shell)[1]);
const k=crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256');
const IV=Buffer.from(/IV=B\("([^"]+)"\)/.exec(shell)[1],'base64');
const CT=Buffer.from(/CT=B\("([^"]+)"\)/.exec(shell)[1],'base64');
const d=crypto.createDecipheriv('aes-256-gcm',k,IV); d.setAuthTag(CT.subarray(CT.length-16));
let inner=Buffer.concat([d.update(CT.subarray(0,CT.length-16)),d.final()]).toString('utf8');
function dec(f){const env=JSON.parse(fs.readFileSync(f,'utf8'));const key=(env.salt&&env.iter)?crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256'):k;const dd=crypto.createDecipheriv('aes-256-gcm',key,Buffer.from(env.iv,'base64'));const ct=Buffer.from(env.ct,'base64');dd.setAuthTag(ct.subarray(ct.length-16));return JSON.parse(Buffer.concat([dd.update(ct.subarray(0,ct.length-16)),dd.final()]).toString('utf8'));}
const live=dec('office/live.enc'), rep=dec('office/reports.enc');
const fb={ live:{updated_at:live.updated_at, events:(live.events||[]).slice(0,40)},
  reports:{ updated_at:rep.updated_at, daily:rep.daily||[], weekly:rep.weekly||[], interactive:rep.interactive||[], broken:rep.broken||[], socials:rep.socials||[], team:rep.team||[] } };
const start=inner.indexOf('window.OFFICE_FALLBACK=')+'window.OFFICE_FALLBACK='.length;
let depth=0,end=-1;
for(let i=start;i<inner.length;i++){const c=inner[i]; if(c==='{')depth++; else if(c==='}'){depth--; if(depth===0){end=i+1;break;}}}
if(end<0) throw new Error('fallback not found');
const oldLen=end-start;
inner=inner.slice(0,start)+JSON.stringify(fb)+inner.slice(end);
console.log('fallback replaced: old',oldLen,'new',JSON.stringify(fb).length);
const iv2 = detIv(k, Buffer.from(inner,'utf8')); const c2=crypto.createCipheriv('aes-256-gcm',k,iv2);
const ct2=Buffer.concat([c2.update(Buffer.from(inner,'utf8')),c2.final(),c2.getAuthTag()]);
writeIfChanged('office/index.html', shell.replace(/IV=B\("[^"]+"\)/,'IV=B("'+iv2.toString('base64')+'")').replace(/CT=B\("[^"]+"\)/,'CT=B("'+ct2.toString('base64')+'")'));

/* نفس النسخة الاحتياطية موجودة كمان جوه office/src.enc (نسخة المصدر اللي الصفحة بتتبني منها).
   لو ما اتزامنتش، أي إعادة بناء من المصدر بترجّع fallback قديم — وده حصل فعلًا (١٧/١٢ مقابل ١٨/١٢). */
try {
  const srcEnv = JSON.parse(fs.readFileSync('office/src.enc','utf8'));
  const sk = crypto.pbkdf2Sync(pw, Buffer.from(srcEnv.salt,'base64'), srcEnv.iter, 32, 'sha256');
  const sd = crypto.createDecipheriv('aes-256-gcm', sk, Buffer.from(srcEnv.iv,'base64'));
  const sct = Buffer.from(srcEnv.ct,'base64'); sd.setAuthTag(sct.subarray(sct.length-16));
  let sbuf = Buffer.concat([sd.update(sct.subarray(0,sct.length-16)), sd.final()]);
  if (sbuf[0] === 0x1f) sbuf = zlib.gunzipSync(sbuf);
  const smap = JSON.parse(sbuf.toString('utf8'));
  const sHtml = smap['index.html'];
  const s2 = sHtml.indexOf('window.OFFICE_FALLBACK=') + 'window.OFFICE_FALLBACK='.length;
  let d2 = 0, e2 = -1;
  for (let i = s2; i < sHtml.length; i++) { const ch = sHtml[i]; if (ch === '{') d2++; else if (ch === '}') { d2--; if (d2 === 0) { e2 = i + 1; break; } } }
  if (s2 > 0 && e2 > 0) {
    smap['index.html'] = sHtml.slice(0, s2) + JSON.stringify(fb) + sHtml.slice(e2);
    const sbuf2 = zlib.gzipSync(Buffer.from(JSON.stringify(smap),'utf8'),{level:9});
    const siv = detIv(sk, sbuf2); const sc = crypto.createCipheriv('aes-256-gcm', sk, siv);
    const sct2 = Buffer.concat([sc.update(sbuf2), sc.final(), sc.getAuthTag()]);
    writeIfChanged('office/src.enc', JSON.stringify({v:srcEnv.v, iter:srcEnv.iter, salt:srcEnv.salt, iv:siv.toString('base64'), ct:sct2.toString('base64')}));
    console.log('src.enc fallback synced');
  } else { console.error('تحذير: fallback مش موجود جوه src.enc'); }
} catch (e) { console.error('تحذير: src.enc مش اتزامن — ' + e.message); }

