#!/usr/bin/env node
/* office-fallback-sync — بيحدّث النسخة الاحتياطية الجوّه office/index.html (window.OFFICE_FALLBACK)
   من نفس مصادر اللايف: office/reports.enc وoffice/live.enc.
   السبب: النسخة دي بتتعرض لما الملفات المشفّرة ما توصلش، ولو قدمت الصفحة بتوري أرقام قديمة
   وكأنها حقيقية. بتشتغل بعد التصدير (scripts/office-export.mjs) في نفس الجولة.
   الاستخدام: OFFICE_PASS=… node scripts/office-fallback-sync.mjs   (أو من ملف الباسكود الافتراضي)
*/
import fs from 'node:fs'; import crypto from 'node:crypto';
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
const iv2=crypto.randomBytes(12); const c2=crypto.createCipheriv('aes-256-gcm',k,iv2);
const ct2=Buffer.concat([c2.update(Buffer.from(inner,'utf8')),c2.final(),c2.getAuthTag()]);
fs.writeFileSync('office/index.html', shell.replace(/IV=B\("[^"]+"\)/,'IV=B("'+iv2.toString('base64')+'")').replace(/CT=B\("[^"]+"\)/,'CT=B("'+ct2.toString('base64')+'")'));
