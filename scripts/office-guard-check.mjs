/* بوابة: ممنوع سكربت محمي بـwindow.__zoX يتحط في النسختين (الظاهرة والمشفّرة).
   اللي بيشتغل هو اللي بيتحمّل الأول، والتاني بيفضل ميت — وأي تعديل عليه يبان كأنه
   نزل وهو ماعدّلش. البوابة دي بتوقف التصدير بدل ما تسمح بالفخ تاني. */
import fs from 'fs'; import crypto from 'crypto';
import { unz } from './office-src-codec.mjs';
const pw = process.env.OFFICE_PASS || fs.readFileSync((process.env.HOME||'/root')+'/.vault/zayroclips-github-io-office-72c7a4/password','utf8').trim();
const h = fs.readFileSync('office/index.html','utf8');
const SALT=Buffer.from(h.match(/SALT=B\("([^"]+)"\)/)[1],'base64'), IV=Buffer.from(h.match(/IV=B\("([^"]+)"\)/)[1],'base64'), ITER=Number(h.match(/ITER=(\d+)/)[1]), CT=Buffer.from(h.match(/CT=B\("([^"]+)"\)/)[1],'base64');
const k=crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'); const d=crypto.createDecipheriv('aes-256-gcm',k,IV); d.setAuthTag(CT.subarray(CT.length-16));
const inner=Buffer.concat([d.update(CT.subarray(0,CT.length-16)),d.final()]).toString('utf8');
const g=(t)=>[...new Set([...t.matchAll(/window\.(__zo[A-Za-z0-9]+)\s*=\s*1/g)].map(m=>m[1]))];
const dup = g(inner).filter((x)=>g(h).includes(x));
if (dup.length) {
  console.error('تسريب نسخة ميتة: السكربتات دي موجودة في الظاهرة والمشفّرة (' + dup.join(', ') + ')');
  console.error('شيل المكرر من الـinner: node scripts/office-dedupe-shell.mjs');
  process.exit(1);
}
console.log('بوابة النسخ: تمام — مفيش سكربت مكرر (' + (g(h).length + g(inner).length) + ' سكربت محمي)');
