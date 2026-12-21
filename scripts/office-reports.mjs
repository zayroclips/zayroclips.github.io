#!/usr/bin/env node
import { detIv, writeIfChanged } from './office-src-codec.mjs';
/* office-reports — يبني office/reports.enc من المصدر الثنائي اللغة.
   القاعدة: كل تقرير بيتكتب عربي + إنجليزي من الأول (title_en / body_en)،
   والسكربت بيرفض أي تقرير ناقص نسخة إنجليزية، عشان مفيش ترجمة بعد النشر.

   الاستخدام:
     node scripts/office-reports.mjs            # من data/reports_src.json (المصدر الوحيد في الريبو)
     node scripts/office-reports.mjs --file X   # من ملف تاني
   الباسورد: OFFICE_PASS أو ملف الـvault الافتراضي.
*/
import fs from 'fs';
import crypto from 'crypto';

const PASS_FILE = process.env.OFFICE_PASS_FILE || ((process.env.HOME || '/root') + '/.vault/zayroclips-github-io-office-72c7a4/password');
const pw = process.env.OFFICE_PASS || fs.readFileSync(PASS_FILE, 'utf8').trim();
const srcPath = (() => { const i = process.argv.indexOf('--file'); return i > -1 ? process.argv[i + 1] : 'data/reports_src.json'; })();

const src = JSON.parse(fs.readFileSync(srcPath, 'utf8'));
const missing = [];
(src.daily || []).forEach((d) => { if (!d.title_en || !d.body_en) missing.push('daily ' + (d.date || '?')); });
(src.weekly || []).forEach((d) => { if (!d.title_en || !d.body_en) missing.push('weekly ' + (d.week || '?')); });
(src.interactive || []).forEach((a) => { if (!a.area_en || !a.status_en || !a.note_en) missing.push('interactive ' + (a.area || '?')); });
(src.broken || []).forEach((b) => { if (!b.area_en || !b.note_en) missing.push('broken ' + (b.area || '?')); });
if (missing.length) {
  console.error('مرفوض: تقارير ناقصة النسخة الإنجليزية —\n  ' + missing.join('\n  '));
  process.exit(1);
}

/* تقارير الفريق وأرقام السوشيال: ملف داخل الريبو عشان أي حد يقراه.
   لو مش موجود، البناء بيكمل عادي من غير قسم الفريق. */
try {
  const teamPath = new URL('../data/team-reports.json', import.meta.url);
  const team = JSON.parse(fs.readFileSync(teamPath, 'utf8'));
  src.team = Array.isArray(team.team) ? team.team : [];
  src.socials = Array.isArray(team.socials) ? team.socials : [];
  src.team_updated_at = team.updated_at || null;
} catch (e) {
  delete src.team; delete src.socials; delete src.team_updated_at;
}

const env = JSON.parse(fs.readFileSync('office/reports.enc', 'utf8'));
const rk = crypto.pbkdf2Sync(pw, Buffer.from(env.salt, 'base64'), env.iter, 32, 'sha256');
/* لو المحتوى هو هو، منكتبش: كل كتابة بتعمل blob جديد في تاريخ الريبو بحجم ميجا. */
let prev = null;
try {
  const d = crypto.createDecipheriv('aes-256-gcm', rk, Buffer.from(env.iv, 'base64'));
  const b = Buffer.from(env.ct, 'base64'); d.setAuthTag(b.subarray(b.length - 16));
  prev = JSON.parse(Buffer.concat([d.update(b.subarray(0, b.length - 16)), d.final()]).toString('utf8'));
} catch (e) { prev = null; }
src.updated_at = new Date().toISOString();
if (prev) {
  const a = { ...prev }, bb = { ...src }; delete a.updated_at; delete bb.updated_at;
  if (JSON.stringify(a) === JSON.stringify(bb)) { console.log(JSON.stringify({ ok: true, unchanged: true, file: 'office/reports.enc' }, null, 1)); process.exit(0); }
}
const iv = detIv(rk, Buffer.from(JSON.stringify(src), 'utf8'));
const c = crypto.createCipheriv('aes-256-gcm', rk, iv);
const ct = Buffer.concat([c.update(Buffer.from(JSON.stringify(src), 'utf8')), c.final(), c.getAuthTag()]);
writeIfChanged('office/reports.enc', JSON.stringify({ v: env.v, iter: env.iter, salt: env.salt, iv: iv.toString('base64'), ct: ct.toString('base64') }));
console.log(JSON.stringify({ ok: true, from: srcPath, daily: (src.daily || []).length, weekly: (src.weekly || []).length, interactive: (src.interactive || []).length, broken: (src.broken || []).length, bytes: fs.statSync('office/reports.enc').size }, null, 1));
