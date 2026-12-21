#!/usr/bin/env node
/* office-board-seed — يخلّي بذرة لوحة المكتب جوه الـinner المشفّر مطابقة لـoffice/office-db.enc.

   ليه: اللوحة بتتحمّل من OFFICE_SEED اللي جوه الصفحة المشفّرة، و`office-db.enc`
   لوحده مش كفاية. السكربت ده بياخد المهام من الـ.enc ويحطها في البذرة، وبيغيّر
   رقم النسخة (هاش المهام) عشان سكربت الدمج في الصفحة يضيف الجديد على الأجهزة
   الموجودة — من غير ما يمسح أو يغيّر أي مهمة موجودة.

   الاستخدام: OFFICE_PASS=… node scripts/office-board-seed.mjs [--dry]
*/
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { unz, gz, detIv, writeIfChanged } from './office-src-codec.mjs';

const PASS_FILE = process.env.OFFICE_PASS_FILE || ((process.env.HOME || '/root') + '/.vault/zayroclips-github-io-office-72c7a4/password');
const pw = process.env.OFFICE_PASS || fs.readFileSync(PASS_FILE, 'utf8').trim();
const dry = process.argv.includes('--dry');

const shell = fs.readFileSync('office/index.html', 'utf8');
const SALT = Buffer.from(/SALT=B\("([^"]+)"\)/.exec(shell)[1], 'base64');
const IV = Buffer.from(/IV=B\("([^"]+)"\)/.exec(shell)[1], 'base64');
const ITER = Number(/ITER=(\d+)/.exec(shell)[1]);
const CT = Buffer.from(/CT=B\("([^"]+)"\)/.exec(shell)[1], 'base64');
const outerKey = crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256');

function decryptEnvelope(file) {
  const env = JSON.parse(fs.readFileSync(file, 'utf8'));
  const k = (env.salt && env.iter) ? crypto.pbkdf2Sync(pw, Buffer.from(env.salt,'base64'), env.iter, 32, 'sha256') : outerKey;
  const d = crypto.createDecipheriv('aes-256-gcm', k, Buffer.from(env.iv,'base64'));
  const ct = Buffer.from(env.ct,'base64');
  d.setAuthTag(ct.subarray(ct.length-16));
  return Buffer.concat([d.update(ct.subarray(0,ct.length-16)), d.final()]);
}

const db = JSON.parse(decryptEnvelope('office/office-db.enc').toString('utf8'));
const tasks = db.tasks || [];
if (!tasks.length) { console.error('office-db.enc فيه صفر مهام — مش هكتب بذرة فاضية.'); process.exit(1); }
/* الهاش على الحقول اللي بتفرق فعلًا — لو الـtimestamps بس اللي اتغيرت، النسخة متتحركش. */
const projects = Array.isArray(db.projects) ? db.projects : [];
const version = 'board-' + crypto.createHash('sha1')
  .update(JSON.stringify([tasks.map((t) => [t.id, t.title, t.status, t.dept, t.owner, t.project]), projects.map((p) => [p.id, p.name, p.nameEn]), (db.activity || []).slice(0, 12).map((a) => [a.at, a.text])]))
  .digest('hex').slice(0, 10);

const dec = crypto.createDecipheriv('aes-256-gcm', outerKey, IV);
dec.setAuthTag(CT.subarray(CT.length-16));
let inner = Buffer.concat([dec.update(CT.subarray(0, CT.length-16)), dec.final()]).toString('utf8');

const activity = (db.activity || []).slice(0, 20);
const actVersion = 'act-' + crypto.createHash('sha1').update(JSON.stringify(activity.map((a) => [a.at, a.text]))).digest('hex').slice(0, 10);
const ACT_RE = /<script>\/\* activity-merge \*\/[\s\S]*?<\/script>/;
const actBlock = '<script>/* activity-merge */\n' +
  '(function(){var V=' + JSON.stringify(actVersion) + ',K="zayro.office.activity.version";' +
  'var SEED=' + JSON.stringify(activity) + ';' +
  'try{if(localStorage.getItem(K)===V)return;}catch(e){return;}' +
  'var raw=null;try{raw=localStorage.getItem("zayro.office.v1");}catch(e){return;}' +
  'if(!raw){try{localStorage.setItem(K,V);}catch(e){}return;}' +
  'var st;try{st=JSON.parse(raw);}catch(e){return;}' +
  'if(!st||!Array.isArray(st.tasks)){try{localStorage.setItem(K,V);}catch(e){}return;}' +
  'st.activity=Array.isArray(st.activity)?st.activity:[];' +
  'var seen={};st.activity.forEach(function(a){if(a&&a.at)seen[a.at+"|"+a.text]=1;});' +
  'st.activity=st.activity.filter(function(a,i,arr){if(!a||a.kind!=="export")return true;return arr.findIndex(function(b){return b&&b.kind==="export"&&b.text===a.text})===i;});' +
  'var added=0;SEED.forEach(function(a){if(!a||!a.at)return;if(seen[a.at+"|"+a.text])return;st.activity.push(a);added++;});' +
  'try{if(added){st.activity.sort(function(a,b){return String(b.at||"").localeCompare(String(a.at||""));});st.activity=st.activity.slice(0,30);' +
  'localStorage.setItem("zayro.office.v1",JSON.stringify(st));}localStorage.setItem(K,V);}catch(e){return;}' +
  'if(added)location.reload();' +
  '})();\n<\/script>';

const innerBefore = inner;
const V_RE = /var V = "[^"]*";/;
const S_RE = /var SEED_TASKS = \[[\s\S]*?\];\n/;
if (!V_RE.test(inner) || !S_RE.test(inner)) {
  console.error('بلوك الدمج مش موجود جوه الـinner — شغّل scripts/office-board-merge-install.mjs الأول.');
  process.exit(1);
}
/* نص الحالة الفاضية: «لسه» بتوحي إن حاجة بايظة — نقول مدة واضحة. */
inner = inner.split('مفيش أنشطة مسجلة لسه.').join('مفيش نشاط في آخر ٢٤ ساعة.');
inner = inner.split('"مفيش أنشطة مسجلة لسه.": "No activity recorded yet."').join('"مفيش نشاط في آخر ٢٤ ساعة.": "No activity in the last 24 hours."');

if (ACT_RE.test(inner)) inner = inner.replace(ACT_RE, actBlock);
else { const bc = inner.lastIndexOf('</body>'); inner = bc < 0 ? inner + actBlock : inner.slice(0, bc) + actBlock + inner.slice(bc); }

const before = inner.match(V_RE)[0];
inner = inner.replace(V_RE, `var V = ${JSON.stringify(version)};`);
inner = inner.replace(S_RE, `var SEED_TASKS = ${JSON.stringify(tasks)};\n`);
/* المشاريع كمان من نفس المصدر: بذرة المشاريع جوه OFFICE_SEED = db.projects،
   عشان مشروع يتشال من البيانات يتشال من اللوحة من غير ما حد يحرّر البذرة بإيده. */
const P_RE = /(\n  projects: )\[[\s\S]*?\](,\n  tasks: \[)/;
if (!projects.length) {
  console.error('office-db.enc فيه صفر مشاريع — سايب بذرة المشاريع زي ما هي.');
} else if (!P_RE.test(inner)) {
  console.error('بلوك projects مش موجود جوه OFFICE_SEED — البذرة ما اتلمستش.');
} else {
  inner = inner.replace(P_RE, `$1${JSON.stringify(projects)}$2`);
}
const versionChanged = before !== `var V = ${JSON.stringify(version)};`;
const changed = versionChanged || inner !== innerBefore;

console.log(JSON.stringify({ version, tasks: tasks.length, open: tasks.filter(t => t.status !== 'done').length, projects: projects.length, versionChanged, innerChanged: inner !== innerBefore, changed, dry }, null, 1));
if (!changed || dry) process.exit(0);

const iv2 = detIv(outerKey, Buffer.from(inner,'utf8'));
const c2 = crypto.createCipheriv('aes-256-gcm', outerKey, iv2);
const ct2 = Buffer.concat([c2.update(Buffer.from(inner,'utf8')), c2.final(), c2.getAuthTag()]);
writeIfChanged('office/index.html', shell
  .replace(/IV=B\("[^"]+"\)/, 'IV=B("' + iv2.toString('base64') + '")')
  .replace(/CT=B\("[^"]+"\)/, 'CT=B("' + ct2.toString('base64') + '")'));

const env = JSON.parse(fs.readFileSync('office/src.enc','utf8'));
const sk = crypto.pbkdf2Sync(pw, Buffer.from(env.salt,'base64'), env.iter, 32, 'sha256');
const sd = crypto.createDecipheriv('aes-256-gcm', sk, Buffer.from(env.iv,'base64'));
const sct = Buffer.from(env.ct,'base64');
sd.setAuthTag(sct.subarray(sct.length-16));
const B = JSON.parse(unz(Buffer.concat([sd.update(sct.subarray(0,sct.length-16)), sd.final()])));
B['index.html'] = inner;
const iv3 = detIv(sk, gz(B));
const sc2 = crypto.createCipheriv('aes-256-gcm', sk, iv3);
const sct2 = Buffer.concat([sc2.update(gz(B)), sc2.final(), sc2.getAuthTag()]);
writeIfChanged('office/src.enc', JSON.stringify({ v: env.v, iter: env.iter, salt: env.salt, iv: iv3.toString('base64'), ct: sct2.toString('base64') }));
console.log('seed + shell + src.enc updated');
