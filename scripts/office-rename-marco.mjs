#!/usr/bin/env node
/* office-rename-marco — ( كلود ) بقى ( ماركو ).
   المالك قال: «اللى ماسك شات تاكسى القاهره يبقى اسمه ماركو».
   الاستبدال بقائمة نصوص صريحة، مش regex على الكلمة: «كلود فلير» (Cloudflare)
   و«شات كلود» بتاع AETHERPINS مش موظفين، ومسحهم غلط.
   الباسورد: OFFICE_PASS أو ملف الفولت. */
import fs from 'node:fs'; import crypto from 'node:crypto';
import { unz, gz, detIv, writeIfChanged } from './office-src-codec.mjs';

const PASS_FILE = process.env.OFFICE_PASS_FILE || ((process.env.HOME || '/root') + '/.vault/zayroclips-github-io-office-72c7a4/password');
const pw = (process.env.OFFICE_PASS || fs.readFileSync(PASS_FILE, 'utf8')).trim();

const MAP = [
  ['مساعدة خارجية على Cairo Taxi من حساب كلود بتاع المالك', 'مساعدة خارجية على Cairo Taxi من حساب ماركو بتاع المالك'],
  ['موود السباق في Cairo Taxi — خطة كلود ثم تنفيذ', 'موود السباق في Cairo Taxi — خطة ماركو ثم تنفيذ'],
  ['محادثة كلود مستمرة لحد آخر اليوم — كلود ماسكها', 'محادثة ماركو مستمرة لحد آخر اليوم — ماركو ماسكها'],
  ['متابعة شات كلود على claude.ai — Cairo Taxi', 'متابعة شات ماركو على claude.ai — Cairo Taxi'],
  ['قراءة شات كلود كاملة واستخراج ملاحظات Cairo Taxi', 'قراءة شات ماركو كاملة واستخراج ملاحظات Cairo Taxi'],
  ['قراءة شات كلود الجديد — خطة تطوير Cairo Taxi', 'قراءة شات ماركو الجديد — خطة تطوير Cairo Taxi']
];
const rep = (s) => MAP.reduce((acc, [a, b]) => acc.split(a).join(b), s);
const count = (s) => MAP.reduce((n, [a]) => n + s.split(a).length - 1, 0);

const outer = fs.readFileSync('office/index.html', 'utf8');
const SALT = Buffer.from(/SALT=B\("([^"]+)"\)/.exec(outer)[1], 'base64');
const ITER = Number(/ITER=(\d+)/.exec(outer)[1]);
const outerKey = () => crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256');
const dec = (env, key) => {
  const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(env.iv, 'base64'));
  const ct = Buffer.from(env.ct, 'base64');
  d.setAuthTag(ct.subarray(ct.length - 16));
  return Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
};
const enc = (buf, key) => {
  const iv = detIv(key, buf);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  return { iv: iv.toString('base64'), ct: Buffer.concat([c.update(buf), c.final(), c.getAuthTag()]).toString('base64') };
};
let total = 0;

/* ١) الحمولة الداخلية في office/index.html (CT) */
{
  const IV = Buffer.from(/IV=B\("([^"]+)"\)/.exec(outer)[1], 'base64');
  const CT = Buffer.from(/CT=B\("([^"]+)"\)/.exec(outer)[1], 'base64');
  const d = crypto.createDecipheriv('aes-256-gcm', outerKey(), IV);
  d.setAuthTag(CT.subarray(CT.length - 16));
  const inner = Buffer.concat([d.update(CT.subarray(0, CT.length - 16)), d.final()]).toString('utf8');
  const n = count(inner);
  if (n) {
    const { iv, ct } = enc(Buffer.from(rep(inner), 'utf8'), outerKey());
    writeIfChanged('office/index.html', outer.replace(/IV=B\("[^"]+"\)/, 'IV=B("' + iv + '")').replace(/CT=B\("[^"]+"\)/, 'CT=B("' + ct + '")'));
    console.log('index.html (inner):', n, 'استبدال');
    total += n;
  } else console.log('index.html (inner): مفيش تغيير');
}

/* ٢) office/src.enc — حمولة مضغوطة بمفتاحها الخاص */
{
  const env = JSON.parse(fs.readFileSync('office/src.enc', 'utf8'));
  const key = crypto.pbkdf2Sync(pw, Buffer.from(env.salt, 'base64'), env.iter, 32, 'sha256');
  const txt = unz(dec(env, key));
  const n = count(txt);
  if (n) {
    const out = enc(gz(JSON.parse(rep(txt))), key);
    writeIfChanged('office/src.enc', JSON.stringify({ v: env.v, iter: env.iter, salt: env.salt, iv: out.iv, ct: out.ct }));
    console.log('src.enc:', n, 'استبدال');
    total += n;
  } else console.log('src.enc: مفيش تغيير');
}

/* ٣) ملفات البيانات المشفّرة بمفتاح الصفحة */
for (const f of ['office/office-db.enc', 'office/tasks-live.enc', 'office/live.enc']) {
  if (!fs.existsSync(f)) continue;
  const env = JSON.parse(fs.readFileSync(f, 'utf8'));
  const key = (env.salt && env.iter) ? crypto.pbkdf2Sync(pw, Buffer.from(env.salt, 'base64'), env.iter, 32, 'sha256') : outerKey();
  const txt = dec(env, key).toString('utf8');
  const n = count(txt);
  if (!n) { console.log(f + ': مفيش تغيير'); continue; }
  const out = enc(Buffer.from(rep(txt), 'utf8'), key);
  const next = { ...env, iv: out.iv, ct: out.ct };
  fs.writeFileSync(f, JSON.stringify(next));
  console.log(f + ':', n, 'استبدال');
  total += n;
}

/* ٤) ملفات المصدر النصية */
for (const f of ['data/office-task-map.json', 'data/todos_export.json', 'data/reports_src.json']) {
  if (!fs.existsSync(f)) continue;
  const s = fs.readFileSync(f, 'utf8');
  const n = count(s);
  if (!n) { console.log(f + ': مفيش تغيير'); continue; }
  fs.writeFileSync(f, rep(s));
  console.log(f + ':', n, 'استبدال');
  total += n;
}
console.log('الإجمالى: ' + total + ' استبدال');
