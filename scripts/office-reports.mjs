#!/usr/bin/env node
/* office-reports — يبني office/reports.enc من المصدر الثنائي اللغة.
   القاعدة: كل تقرير بيتكتب عربي + إنجليزي من الأول (title_en / body_en)،
   والسكربت بيرفض أي تقرير ناقص نسخة إنجليزية، عشان مفيش ترجمة بعد النشر.

   الاستخدام:
     node scripts/office-reports.mjs            # من /home/sandbox/zcstate/reports_src.json
     node scripts/office-reports.mjs --file X   # من ملف تاني
   الباسورد: OFFICE_PASS أو ملف الـvault الافتراضي.
*/
import fs from 'fs';
import crypto from 'crypto';

const PASS_FILE = process.env.OFFICE_PASS_FILE || '/home/sandbox/.vault/zayroclips-github-io-office-72c7a4/password';
const pw = process.env.OFFICE_PASS || fs.readFileSync(PASS_FILE, 'utf8').trim();
const srcPath = (() => { const i = process.argv.indexOf('--file'); return i > -1 ? process.argv[i + 1] : '/home/sandbox/zcstate/reports_src.json'; })();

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

src.updated_at = new Date().toISOString();
const env = JSON.parse(fs.readFileSync('office/reports.enc', 'utf8'));
const iv = crypto.randomBytes(12);
const k = crypto.pbkdf2Sync(pw, Buffer.from(env.salt, 'base64'), env.iter, 32, 'sha256');
const c = crypto.createCipheriv('aes-256-gcm', k, iv);
const ct = Buffer.concat([c.update(Buffer.from(JSON.stringify(src), 'utf8')), c.final(), c.getAuthTag()]);
fs.writeFileSync('office/reports.enc', JSON.stringify({ v: env.v, iter: env.iter, salt: env.salt, iv: iv.toString('base64'), ct: ct.toString('base64') }));
console.log(JSON.stringify({ ok: true, from: srcPath, daily: (src.daily || []).length, weekly: (src.weekly || []).length, interactive: (src.interactive || []).length, broken: (src.broken || []).length, bytes: fs.statSync('office/reports.enc').size }, null, 1));
