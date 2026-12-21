#!/usr/bin/env node
/* office-footer-telegram — يحط لينك قناة تيليجرام في فوتر المكتب.
   نفس شكل لينكات السوشيال في فوتر الموقع الرئيسي (أيقونة + اسم + الهاندل)،
   بس بألوان المكتب. بيعدّل الـ inner المشفّر + office/index.html مع بعض،
   وبيرفع نسخة الـ sw. تشغيله أكتر من مرة آمن (بيتخطى لو موجود).

   الاستخدام: OFFICE_PASS=… node scripts/office-footer-telegram.mjs
*/
import fs from 'fs';
import crypto from 'crypto';
import { unz, gz, detIv, writeIfChanged } from './office-src-codec.mjs';

const pw = process.env.OFFICE_PASS;
if (!pw) { console.error('OFFICE_PASS is required (office passcode)'); process.exit(1); }

const TELEGRAM = 'https://t.me/zayroclips';
const ICON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path fill="#26A5E4" d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.259-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>';

const BLOCK = `
  <style>
  .office-foot{margin:20px 0 10px;padding-top:16px;border-top:1px solid #22222f;display:flex;justify-content:center;flex-wrap:wrap;gap:10px;font-family:Cairo,"DM Sans",sans-serif}
  .office-foot-link{display:inline-flex;align-items:center;gap:8px;padding:9px 15px;border:1px solid #26a5e455;border-radius:999px;background:#12202b;color:#e8f4ff;font-size:13.5px;font-weight:700;text-decoration:none;letter-spacing:0;line-height:1.2}
  .office-foot-link:hover,.office-foot-link:focus-visible{background:#16303f;border-color:#26a5e4aa;color:#fff}
  .office-foot-link svg{flex:0 0 auto}
  .office-foot-handle{font-weight:500;font-size:12px;color:#8fc8e8;letter-spacing:0}
  @media (max-width:760px){.office-foot{margin-bottom:84px}}
  </style>
  <footer class="office-foot" aria-label="روابط المكتب / Office links">
    <a class="office-foot-link" href="${TELEGRAM}" target="_blank" rel="noopener">${ICON}<span>Telegram</span><span class="office-foot-handle" dir="ltr">@zayroclips</span></a>
  </footer>
`;

/* ---- 1) الـ inner المشفّر جوه office/index.html ---- */
const h0 = fs.readFileSync('office/index.html', 'utf8');
const SALT = Buffer.from(h0.match(/SALT=B\("([^"]+)"\)/)[1], 'base64');
const IV = Buffer.from(h0.match(/IV=B\("([^"]+)"\)/)[1], 'base64');
const ITER = Number(h0.match(/ITER=(\d+)/)[1]);
const CT = Buffer.from(h0.match(/CT=B\("([^"]+)"\)/)[1], 'base64');
const key = crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256');
const dec = crypto.createDecipheriv('aes-256-gcm', key, IV);
dec.setAuthTag(CT.subarray(CT.length - 16));
let inner = Buffer.concat([dec.update(CT.subarray(0, CT.length - 16)), dec.final()]).toString('utf8');

if (inner.includes('office-foot-link')) {
  console.log('telegram footer already present — nothing to do');
  process.exit(0);
}

const MARK = '\n  </main>\n';
if (inner.split(MARK).length - 1 !== 1) { console.error('main closing tag count bad: ' + (inner.split(MARK).length - 1)); process.exit(1); }
inner = inner.replace(MARK, '\n' + BLOCK + '  </main>\n');

const iv2 = detIv(crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256'), Buffer.from(inner, 'utf8'));
const c2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256'), iv2);
const ct2 = Buffer.concat([c2.update(Buffer.from(inner, 'utf8')), c2.final(), c2.getAuthTag()]);
const h = h0
  .replace(/IV=B\("[^"]+"\)/, 'IV=B("' + iv2.toString('base64') + '")')
  .replace(/CT=B\("[^"]+"\)/, 'CT=B("' + ct2.toString('base64') + '")');
writeIfChanged('office/index.html', h);

/* ---- 2) نفس الـ inner جوه src.enc ---- */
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

/* ---- 3) نسخة الـ service worker ---- */
let sw = fs.readFileSync('sw.js', 'utf8');
sw = sw.replace(/const VERSION = "[^"]+"/, 'const VERSION = "2026-12-13-v99-16"');
fs.writeFileSync('sw.js', sw);

console.log(JSON.stringify({ ok: true, inner: inner.length, footer: inner.includes('office-foot-link'), telegram: TELEGRAM, sw: (sw.match(/const VERSION = "([^"]+)"/) || [])[1] }));
