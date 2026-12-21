/* وضع اختبار لكارت الموافقات: ?noFeed=1
   الحالة اللي الكود بيحميها («الفيد مش متحمّل → الرقم «—» مش ٠») مكانت قابلة للاختبار،
   وستارة محدش شافها بتشتغل مش معروف إنها شغالة. السويتش ده بيعمل حاجة واحدة بس:
   بيتجاهل فيد المهام. مابيقلبش أرقام ولا بيخفي مهام ولا بيغيّر أي محتوى تاني،
   وبيبان على الشاشة إنه وضع اختبار. */
import fs from 'fs'; import crypto from 'crypto';
import { unz, gz, detIv, writeIfChanged } from './office-src-codec.mjs';
const pw = process.env.OFFICE_PASS || fs.readFileSync((process.env.HOME||'/root')+'/.vault/zayroclips-github-io-office-72c7a4/password','utf8').trim();

const OLD_PAINT = "  function paint(){\n    var v=document.getElementById('zoApprovalsValue'); if(!v) return;\n    var n=document.getElementById('zoApprovalsNote');\n    if (needs===null) {";
const NEW_PAINT = "  var noFeed = /(?:^|[?&])noFeed=1(?:&|$)/.test(location.search);\n  function paint(){\n    var v=document.getElementById('zoApprovalsValue'); if(!v) return;\n    var n=document.getElementById('zoApprovalsNote');\n    if (noFeed) { v.textContent='—'; if(n) n.textContent='وضع اختبار — الفيد متجاهل · الرقم مش متاح'; return; }\n    if (needs===null) {";
const OLD_LOAD = "  function load(){\n    var raw=''; try { raw=sessionStorage.getItem('zayro.office.key.v1'); } catch(e){}";
const NEW_LOAD = "  function load(){\n    if (noFeed) return;   /* وضع الاختبار: مش بنقرا الفيد خالص */\n    var raw=''; try { raw=sessionStorage.getItem('zayro.office.key.v1'); } catch(e){}";

function patch(txt, tag) {
  if (txt.includes('noFeed=1')) { console.log(tag + ': already'); return txt; }
  for (const [o, n, what] of [[OLD_PAINT, NEW_PAINT, 'paint'], [OLD_LOAD, NEW_LOAD, 'load']]) {
    const c = txt.split(o).length - 1;
    if (c !== 1) { console.error(tag + ': ' + what + ' marker count ' + c); process.exit(1); }
    txt = txt.replace(o, n);
  }
  console.log(tag + ': patched');
  return txt;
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
