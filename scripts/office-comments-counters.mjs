#!/usr/bin/env node
/* office-comments-counters — بيحقن عدّادين حقيقيين فى لوحة المكتب:
   «تعليقات مستنية» و«طلبات حذف مفتوحة»، بيقروا من /api?stats=1 على zayroclips.pages.dev.
   العدّاد بيعرض «—» لو الطلب فشل — مش صفر كدب.
   الاستخدام: OFFICE_PASS=… node scripts/office-comments-counters.mjs   (أو من ملف الفولت)
*/
import fs from 'node:fs';
import crypto from 'node:crypto';
import { unz, gz, detIv, writeIfChanged } from './office-src-codec.mjs';

const pw = fs.readFileSync(process.env.OFFICE_PASS_FILE || ((process.env.HOME || '/root') + '/.vault/zayroclips-github-io-office-72c7a4/password'), 'utf8').trim();
const MARK = '__zoCommentsCounters';
const shell = fs.readFileSync('office/index.html', 'utf8');


const CARDS =
  "'<article class=\"zo-stat\" style=\"--zo-accent:#68e4ed\"><span>تعليقات مستنية / PENDING COMMENTS</span><strong id=\"zoCommentsValue\">—</strong><small>بتراجع من شاشة الإدارة</small></article>' +\n      " +
  "'<article class=\"zo-stat\" style=\"--zo-accent:#ffd166\"><span>طلبات حذف / DELETE REQUESTS</span><strong id=\"zoRequestsValue\">—</strong><small>الرد خلال ٦ أيام عمل</small></article>' +\n      ";

const BLOCK = `<script>
/* ${MARK} — عدّادات التعليقات وطلبات الحذف من API الموقع (zayroclips.pages.dev). */
(function(){
  var API='https://zayroclips.pages.dev/api?stats=1';
  function paint(){
    var c=document.getElementById('zoCommentsValue'), r=document.getElementById('zoRequestsValue');
    if(!c || !r) return;
    fetch(API,{cache:'no-store'}).then(function(x){ return x.json(); }).then(function(d){
      c.textContent = (d && typeof d.pending==='number') ? String(d.pending) : '—';
      r.textContent = (d && typeof d.requests==='number') ? String(d.requests) : '—';
    }).catch(function(){ c.textContent='—'; r.textContent='—'; });
  }
  var tries = 0;
  (function wait(){
    if (document.getElementById('zoCommentsValue')) { paint(); }
    else if (tries++ < 40) { setTimeout(wait, 2000); }
  })();
  setInterval(paint, 120000);
})();
</script>`;

const SALT = Buffer.from(/SALT=B\("([^"]+)"\)/.exec(shell)[1], 'base64');
const ITER = Number(/ITER=(\d+)/.exec(shell)[1]);
const IV = Buffer.from(/IV=B\("([^"]+)"\)/.exec(shell)[1], 'base64');
const CT = Buffer.from(/CT=B\("([^"]+)"\)/.exec(shell)[1], 'base64');
const key = crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256');
const dec = crypto.createDecipheriv('aes-256-gcm', key, IV);
dec.setAuthTag(CT.subarray(CT.length - 16));
let inner = Buffer.concat([dec.update(CT.subarray(0, CT.length - 16)), dec.final()]).toString('utf8');

const anchor = "'</div>' +\n      '<div class=\"zo-dashboard-grid\">";
if (!inner.includes(anchor) && !inner.includes('zoCommentsValue')) { console.error('anchor not found in inner — abort'); process.exit(1); }
if (!inner.includes('zoCommentsValue')) inner = inner.replace(anchor, CARDS + anchor);
/* استبدال بلوك قديم لو موجود (idempotent) */
const re = /<script>\n\/\* __zoCommentsCounters[\s\S]*?<\/script>/;
inner = re.test(inner) ? inner.replace(re, BLOCK) : inner.replace('</body>', BLOCK + '\n</body>');


const iv2 = detIv(crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256'), Buffer.from(inner, 'utf8'));
const c2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256'), iv2);
const ct2 = Buffer.concat([c2.update(Buffer.from(inner, 'utf8')), c2.final(), c2.getAuthTag()]);
const nextShell = shell
  .replace(/IV=B\("[^"]+"\)/, 'IV=B("' + iv2.toString('base64') + '")')
  .replace(/CT=B\("[^"]+"\)/, 'CT=B("' + ct2.toString('base64') + '")');
writeIfChanged('office/index.html', nextShell);

const env = JSON.parse(fs.readFileSync('office/src.enc', 'utf8'));
const sk = crypto.pbkdf2Sync(pw, Buffer.from(env.salt, 'base64'), env.iter, 32, 'sha256');
const sd = crypto.createDecipheriv('aes-256-gcm', sk, Buffer.from(env.iv, 'base64'));
const sct = Buffer.from(env.ct, 'base64');
sd.setAuthTag(sct.subarray(sct.length - 16));
const B = JSON.parse(unz(Buffer.concat([sd.update(sct.subarray(0, sct.length - 16)), sd.final()])));
B['index.html'] = inner;
const iv3 = detIv(crypto.pbkdf2Sync(pw, Buffer.from(env.salt, 'base64'), env.iter, 32, 'sha256'), gz(B));
const sc2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw, Buffer.from(env.salt, 'base64'), env.iter, 32, 'sha256'), iv3);
const sct2 = Buffer.concat([sc2.update(gz(B)), sc2.final(), sc2.getAuthTag()]);
writeIfChanged('office/src.enc', JSON.stringify({ v: env.v, iter: env.iter, salt: env.salt, iv: iv3.toString('base64'), ct: sct2.toString('base64') }));

fs.mkdirSync('office-src/migrated', { recursive: true });
fs.writeFileSync('office-src/migrated/comments-counters.js', BLOCK.replace(/^<script>\n?/, '').replace(/<\/script>$/, ''));
console.log(JSON.stringify({ ok: true, cards: 2, innerHasMark: inner.includes(MARK), shellBytes: nextShell.length }));
