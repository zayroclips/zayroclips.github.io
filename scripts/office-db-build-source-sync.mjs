#!/usr/bin/env node
/* office-db-build-source-sync — writes the db tasks (and any new departments /
   people) into the build source `data.js` inside office/src.enc, so the first
   paint matches the published feed instead of showing last week's numbers.
   Run from the repo root with OFFICE_PASS set. */
import fs from 'fs'; import crypto from 'crypto';
import { unz, gz, detIv, writeIfChanged } from './office-src-codec.mjs';
const pw = process.env.OFFICE_PASS;
if (!pw) { console.error('OFFICE_PASS is required'); process.exit(1); }
const html = fs.readFileSync('office/index.html','utf8');
const SALT = Buffer.from(html.match(/SALT=B\("([^"]+)"\)/)[1],'base64');
const ITER = Number(html.match(/ITER=(\d+)/)[1]);
const k = crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256');

const denv = JSON.parse(fs.readFileSync('office/office-db.enc','utf8'));
const dd = crypto.createDecipheriv('aes-256-gcm',k,Buffer.from(denv.iv,'base64'));
const dct = Buffer.from(denv.ct,'base64'); dd.setAuthTag(dct.subarray(dct.length-16));
const db = JSON.parse(Buffer.concat([dd.update(dct.subarray(0,dct.length-16)),dd.final()]).toString('utf8'));

const env = JSON.parse(fs.readFileSync('office/src.enc','utf8'));
const sk = crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256');
const sd = crypto.createDecipheriv('aes-256-gcm',sk,Buffer.from(env.iv,'base64'));
const sct = Buffer.from(env.ct,'base64'); sd.setAuthTag(sct.subarray(sct.length-16));
const B = JSON.parse(unz(Buffer.concat([sd.update(sct.subarray(0,sct.length-16)),sd.final()])));

let dj = B['data.js'];
function replaceBlock(src, key, value) {
  const marker = key + ': [';
  const start = src.indexOf(marker);
  if (start < 0) throw new Error('block not found: ' + key);
  let i = src.indexOf('[', start), depth = 0, inStr = null, esc = false;
  for (; i < src.length; i++) {
    const c = src[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === inStr) inStr = null; continue; }
    if (c === '"' || c === "'") { inStr = c; continue; }
    if (c === '[') depth++;
    else if (c === ']') { depth--; if (depth === 0) break; }
  }
  return src.slice(0, src.indexOf('[', start)) + JSON.stringify(value, null, 2) + src.slice(i + 1);
}
dj = replaceBlock(dj, 'tasks', db.tasks);
dj = replaceBlock(dj, 'departments', db.departments);
dj = replaceBlock(dj, 'people', db.people);
B['data.js'] = dj;

// the page also carries an inline copy of the seed data inside the inner HTML
const h0 = fs.readFileSync('office/index.html','utf8');
const IV = Buffer.from(h0.match(/IV=B\("([^"]+)"\)/)[1],'base64');
const CT = Buffer.from(h0.match(/CT=B\("([^"]+)"\)/)[1],'base64');
const id_ = crypto.createDecipheriv('aes-256-gcm', k, IV); id_.setAuthTag(CT.subarray(CT.length-16));
let inner = Buffer.concat([id_.update(CT.subarray(0,CT.length-16)),id_.final()]).toString('utf8');
inner = replaceBlock(inner, 'tasks', db.tasks);
inner = replaceBlock(inner, 'departments', db.departments);
inner = replaceBlock(inner, 'people', db.people);
const iv2 = detIv(k, Buffer.from(inner,'utf8'));
const ic = crypto.createCipheriv('aes-256-gcm', k, iv2);
const ict = Buffer.concat([ic.update(Buffer.from(inner,'utf8')),ic.final(),ic.getAuthTag()]);
writeIfChanged('office/index.html', h0.replace(/IV=B\("[^"]+"\)/,'IV=B("'+iv2.toString('base64')+'")').replace(/CT=B\("[^"]+"\)/,'CT=B("'+ict.toString('base64')+'")'));
console.log('inner seed synced');

const iv3 = detIv(k, gz(B));
const sc2 = crypto.createCipheriv('aes-256-gcm', k, iv3);
const sct2 = Buffer.concat([sc2.update(gz(B)),sc2.final(),sc2.getAuthTag()]);
writeIfChanged('office/src.enc', JSON.stringify({v:env.v,iter:env.iter,salt:env.salt,iv:iv3.toString('base64'),ct:sct2.toString('base64')}));
console.log('data.js synced: tasks', db.tasks.length, '| depts', db.departments.length, '| people', db.people.length);
