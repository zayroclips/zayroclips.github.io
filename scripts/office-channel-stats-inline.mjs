#!/usr/bin/env node
/* office-channel-stats-inline — يخلّي سكريبت أرقام القناة جزء من الـ inner المشفّر
   وكمان ملف مصدر في office-src، بدل ما يكون في قشرة office/index.html بس.

   السبب: القشرة ممكن تتبني من جديد، وساعتها السكريبت يختفي بصمت. النسخة اللي
   في القشرة هي المصدر الوحيد (single source): السكربت ده بيقراها وينسخها.

   الاستخدام: OFFICE_PASS=… node scripts/office-channel-stats-inline.mjs
*/
import fs from 'fs';
import crypto from 'crypto';
import { unz, gz, detIv, writeIfChanged } from './office-src-codec.mjs';

const pw = process.env.OFFICE_PASS;
if (!pw) { console.error('OFFICE_PASS is required (office passcode)'); process.exit(1); }

const shell = fs.readFileSync('office/index.html', 'utf8');

/* ---- 1) هات بلوك السكريبت من القشرة ---- */
const marker = '__zoChannelStats';
const at = shell.indexOf(marker);
if (at < 0) { console.error('channel-stats script not found in office/index.html'); process.exit(1); }
const open = shell.lastIndexOf('<script>', at);
const close = shell.indexOf('</script>', at) + '</script>'.length;
if (open < 0 || close <= open) { console.error('could not bracket the script block'); process.exit(1); }
const block = shell.slice(open, close);

/* ---- 2) اكتبه كمصدر في office-src ---- */
const srcOut = 'office-src/migrated/channel-stats.js';
fs.mkdirSync('office-src/migrated', { recursive: true });
fs.writeFileSync(srcOut, '/* أرقام القناة على لوحة المكتب — مصدر.\n' +
  '   لازم يتحمّل بعد boot.js/office.js، وبيحقن كروت .zo-stat[data-zo-channel] في لوحة المكتب.\n' +
  '   نفس البلوك موجود في الـ inner المشفّر جوه office/index.html (scripts/office-channel-stats-inline.mjs). */\n' +
  block.replace(/^<script>\n?/, '').replace(/<\/script>$/, ''));

/* ---- 3) فك تشفير الـ inner ---- */
const SALT = Buffer.from(shell.match(/SALT=B\("([^"]+)"\)/)[1], 'base64');
const IV = Buffer.from(shell.match(/IV=B\("([^"]+)"\)/)[1], 'base64');
const ITER = Number(shell.match(/ITER=(\d+)/)[1]);
const CT = Buffer.from(shell.match(/CT=B\("([^"]+)"\)/)[1], 'base64');
const key = crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256');
const dec = crypto.createDecipheriv('aes-256-gcm', key, IV);
dec.setAuthTag(CT.subarray(CT.length - 16));
let inner = Buffer.concat([dec.update(CT.subarray(0, CT.length - 16)), dec.final()]).toString('utf8');

if (inner.includes(marker)) {
  console.log('channel-stats script already inside the inner — nothing to re-encrypt');
} else {
  /* the inner is written straight into the document, so a script at its end runs */
  const bodyClose = inner.lastIndexOf('</body>');
  inner = bodyClose < 0 ? inner + '\n' + block + '\n' : inner.slice(0, bodyClose) + block + '\n' + inner.slice(bodyClose);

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
}

let sw = fs.readFileSync('sw.js', 'utf8');
sw = sw.replace(/const VERSION = "[^"]+"/, 'const VERSION = "2026-12-14-v99-21"');
fs.writeFileSync('sw.js', sw);

console.log(JSON.stringify({ ok: true, blockBytes: block.length, innerHasScript: inner.includes(marker), source: srcOut, sw: (sw.match(/const VERSION = "([^"]+)"/) || [])[1] }));
