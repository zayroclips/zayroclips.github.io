/* كارت الموافقات: الرقم مايبقاش ٠ كدب.
   قبل كده، أي حد يفتح المكتب مقفول (زائر أو جلسة جديدة) كان يشوف «٠ موافقات»
   لأن مفتاح فك التشفير مش موجود في الجلسة، فالكارت مايعرفش يحسب حاجة ويقول صفر.
   الصفر معناه «مفيش حاجة مستنياك» — وده مش صحيح. بقى «—» مع سبب واضح. */
import fs from 'fs'; import crypto from 'crypto';
import { unz, gz, detIv, writeIfChanged } from './office-src-codec.mjs';
const pw = process.env.OFFICE_PASS || fs.readFileSync((process.env.HOME||'/root')+'/.vault/zayroclips-github-io-office-72c7a4/password','utf8').trim();
const OLD = "if (needs===null) { v.textContent=String(decisionsPending()); if(n) n.textContent='بنحسب مهام نظام المهام…'; return; }";
const NEW = "if (needs===null) { v.textContent='—'; if(n) n.textContent='الرقم مش متاح قبل فتح المكتب — بيتحسب من مهام المالك والقرارات'; return; }";
function patch(txt, tag) {
  if (txt.includes(NEW)) { console.log(tag+': already patched'); return txt; }
  const n = txt.split(OLD).length - 1;
  if (n !== 1) { console.error(tag+': marker count ' + n); process.exit(1); }
  console.log(tag+': patched');
  return txt.replace(OLD, NEW);
}
const h0 = fs.readFileSync('office/index.html','utf8');
const SALT = Buffer.from(h0.match(/SALT=B\("([^"]+)"\)/)[1],'base64');
const IV = Buffer.from(h0.match(/IV=B\("([^"]+)"\)/)[1],'base64');
const ITER = Number(h0.match(/ITER=(\d+)/)[1]);
const CT = Buffer.from(h0.match(/CT=B\("([^"]+)"\)/)[1],'base64');
const k = crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256');
const d = crypto.createDecipheriv('aes-256-gcm',k,IV); d.setAuthTag(CT.subarray(CT.length-16));
let inner = Buffer.concat([d.update(CT.subarray(0,CT.length-16)),d.final()]).toString('utf8');
inner = patch(inner,'inner');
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
console.log('done | inner', inner.length);
