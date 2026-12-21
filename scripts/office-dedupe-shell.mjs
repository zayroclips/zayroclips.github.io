/* النسخة الميتة: سكربتات موجودة في النسخة الظاهرة (index.html) وجوه الـinner المشفّر
   كمان. الظاهرة بتشتغل الأول وبتحجز الـguard (window.__zoX = 1)، فنسخة الـinner
   مابتنفّذش أبداً. وجودها فخ: أي حد يعدّل المشفّرة يفتكر إنه عدّل الصفحة وهو ماعدّلش.
   السكربت ده بيشيل المكرر من الـinner، وبيسيب اللي موجود في الـinner بس. */
import fs from 'fs'; import crypto from 'crypto';
import { unz, gz, detIv, writeIfChanged } from './office-src-codec.mjs';
const pw = process.env.OFFICE_PASS || fs.readFileSync((process.env.HOME||'/root')+'/.vault/zayroclips-github-io-office-72c7a4/password','utf8').trim();
const h0 = fs.readFileSync('office/index.html','utf8');
const SALT=Buffer.from(h0.match(/SALT=B\("([^"]+)"\)/)[1],'base64'), IV=Buffer.from(h0.match(/IV=B\("([^"]+)"\)/)[1],'base64'), ITER=Number(h0.match(/ITER=(\d+)/)[1]), CT=Buffer.from(h0.match(/CT=B\("([^"]+)"\)/)[1],'base64');
const k=crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256');
const d=crypto.createDecipheriv('aes-256-gcm',k,IV); d.setAuthTag(CT.subarray(CT.length-16));
let inner=Buffer.concat([d.update(CT.subarray(0,CT.length-16)),d.final()]).toString('utf8');
const guardsIn = (t) => [...new Set([...t.matchAll(/window\.(__zo[A-Za-z0-9]+)\s*=\s*1/g)].map(m=>m[1]))];
const dup = guardsIn(inner).filter((g) => h0.includes('window.'+g+' = 1'));
if (!dup.length) { console.log('مفيش نسخة مكررة — الـinner نضيف'); process.exit(0); }
for (const g of dup) {
  const i = inner.indexOf('window.'+g+' = 1');
  let s = inner.lastIndexOf('(function', i);
  const lineStart = inner.lastIndexOf('\n', s) + 1;
  /* لو قبل البلوك تعليق في نفس السطر، بنشيله معاه */
  const before = inner.slice(lineStart, s);
  if (/^\s*\/\*.*\*\/\s*$/.test(before)) s = lineStart;
  const e = inner.indexOf('\n})();', i);
  if (s < 0 || e < 0) { console.error('حدود البلوك مش واضحة: ' + g); process.exit(1); }
  const block = inner.slice(s, e + 7);
  if (block.length > 20000) { console.error('بلوك كبير على غير المتوقع: ' + g + ' ' + block.length); process.exit(1); }
  inner = inner.slice(0, s) + inner.slice(e + 7);
  console.log('اتشال من الـinner: ' + g + ' (' + block.length + ' حرف)');
}
const left = guardsIn(inner).filter((g) => h0.includes('window.'+g+' = 1'));
if (left.length) { console.error('لسه فيه مكرر: ' + left.join(',')); process.exit(1); }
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
console.log('تم | inner ' + inner.length);
