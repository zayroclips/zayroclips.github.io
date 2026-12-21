import fs from 'fs'; import crypto from 'crypto';
import { unz, gz, detIv, writeIfChanged } from './office-src-codec.mjs';
const pw = process.env.OFFICE_PASS;
if (!pw) { console.error('OFFICE_PASS is required (office passcode)'); process.exit(1); }
const AR_OLD='الأرشيف والنسخ الاحتياطي', AR_NEW='المراجع والمصادر والأرشيف';
const EN_OLD='Archive & Backup', EN_NEW='References, Sources & Archive';
const rep=(s)=>s.split(AR_OLD).join(AR_NEW).split(EN_OLD).join(EN_NEW);

const h0 = fs.readFileSync('office/index.html','utf8');
const SALT = Buffer.from(h0.match(/SALT=B\("([^"]+)"\)/)[1],'base64');
const IV = Buffer.from(h0.match(/IV=B\("([^"]+)"\)/)[1],'base64');
const ITER = Number(h0.match(/ITER=(\d+)/)[1]);
const CT = Buffer.from(h0.match(/CT=B\("([^"]+)"\)/)[1],'base64');
const k = crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256');

// 1) inner html
const d = crypto.createDecipheriv('aes-256-gcm',k,IV); d.setAuthTag(CT.subarray(CT.length-16));
let inner = Buffer.concat([d.update(CT.subarray(0,CT.length-16)),d.final()]).toString('utf8');
const before = (inner.match(new RegExp(AR_OLD,'g'))||[]).length + (inner.match(/Archive & Backup/g)||[]).length;
inner = rep(inner);
const after = (inner.match(new RegExp(AR_OLD,'g'))||[]).length + (inner.match(/Archive & Backup/g)||[]).length;
console.log('inner replaced:', before, '-> remaining', after);
const iv2 = detIv(crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), Buffer.from(inner,'utf8'));
const c2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), iv2);
const ct2 = Buffer.concat([c2.update(Buffer.from(inner,'utf8')),c2.final(),c2.getAuthTag()]);
writeIfChanged('office/index.html', h0.replace(/IV=B\("[^"]+"\)/,'IV=B("'+iv2.toString('base64')+'")').replace(/CT=B\("[^"]+"\)/,'CT=B("'+ct2.toString('base64')+'")'));

// 2) src.enc bundle
const env = JSON.parse(fs.readFileSync('office/src.enc','utf8'));
const sk = crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256');
const sd = crypto.createDecipheriv('aes-256-gcm',sk,Buffer.from(env.iv,'base64'));
const sct = Buffer.from(env.ct,'base64'); sd.setAuthTag(sct.subarray(sct.length-16));
const B = JSON.parse(unz(Buffer.concat([sd.update(sct.subarray(0,sct.length-16)),sd.final()])));
for (const key of Object.keys(B)) {
  const s = typeof B[key] === 'string' ? B[key] : JSON.stringify(B[key]);
  if (s.includes(AR_OLD) || s.includes(EN_OLD)) { B[key] = rep(s); console.log('bundle key updated:', key); }
}
B['index.html'] = inner;
const iv3 = detIv(crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256'), gz(B));
const sc2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256'), iv3);
const sct2 = Buffer.concat([sc2.update(gz(B)),sc2.final(),sc2.getAuthTag()]);
writeIfChanged('office/src.enc', JSON.stringify({v:env.v,iter:env.iter,salt:env.salt,iv:iv3.toString('base64'),ct:sct2.toString('base64')}));

// 3) office-db.enc
const denv = JSON.parse(fs.readFileSync('office/office-db.enc','utf8'));
const dk = crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256');
const dd = crypto.createDecipheriv('aes-256-gcm',dk,Buffer.from(denv.iv,'base64'));
const dct = Buffer.from(denv.ct,'base64'); dd.setAuthTag(dct.subarray(dct.length-16));
let dbStr = Buffer.concat([dd.update(dct.subarray(0,dct.length-16)),dd.final()]).toString('utf8');
const dbBefore = (dbStr.match(new RegExp(AR_OLD,'g'))||[]).length + (dbStr.match(/Archive & Backup/g)||[]).length;
dbStr = rep(dbStr);
console.log('db replaced:', dbBefore, '-> remaining', (dbStr.match(new RegExp(AR_OLD,'g'))||[]).length);
const iv4 = detIv(crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), Buffer.from(dbStr,'utf8'));
const dc2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), iv4);
const dct2 = Buffer.concat([dc2.update(Buffer.from(dbStr,'utf8')),dc2.final(),dc2.getAuthTag()]);
writeIfChanged('office/office-db.enc', JSON.stringify({v:denv.v,iv:iv4.toString('base64'),ct:dct2.toString('base64')}));

// 4) _data/glossary.json
const g = fs.readFileSync('_data/glossary.json','utf8');
console.log('glossary replaced:', (g.match(new RegExp(AR_OLD,'g'))||[]).length);
fs.writeFileSync('_data/glossary.json', rep(g));

// 5) sw
let sw = fs.readFileSync('sw.js','utf8');
sw = sw.replace(/const VERSION = "[^"]+"/, 'const VERSION = "2026-12-12-v69-1"');
fs.writeFileSync('sw.js', sw);
fs.writeFileSync('/tmp/inner_v69.html', inner);
console.log('v69 built');
