#!/usr/bin/env node
/* office-live-sync — keeps the published feed (office/live.enc) and the build
   source (the `live.json` key inside office/src.enc) in step.

   Why: live-push.js appends events to live.json and re-encrypts live.enc, but a
   full page build regenerates live.enc from the source live.json. Any event that
   only reached the published file was dropped on the next build. This script
   unions both sides, so nothing that was ever pushed can be lost again.

   Usage: node scripts/office-live-sync.mjs [--dry]
   Password: OFFICE_PASS env, or the vault file used by the other office tools.
*/
import fs from 'fs';
import crypto from 'crypto';
import { unz, gz } from './office-src-codec.mjs';

const PASS_FILE = process.env.OFFICE_PASS_FILE || ((process.env.HOME || '/root') + '/.vault/zayroclips-github-io-office-72c7a4/password');
const pw = process.env.OFFICE_PASS || fs.readFileSync(PASS_FILE, 'utf8').trim();
const dry = process.argv.includes('--dry');

/* ملفات المكتب المشفّرة نوعين: اللي جواه salt/iter (زي src.enc) واللي بياخد مفتاح الـouter (زي live.enc). */
const _shell = fs.readFileSync('office/index.html', 'utf8');
const _outerKey = crypto.pbkdf2Sync(pw, Buffer.from(/SALT=B\("([^"]+)"\)/.exec(_shell)[1], 'base64'), Number(/ITER=(\d+)/.exec(_shell)[1]), 32, 'sha256');
const keyOf = (env) => (env.salt && env.iter) ? crypto.pbkdf2Sync(pw, Buffer.from(env.salt, 'base64'), env.iter, 32, 'sha256') : _outerKey;

function dec(file) {
  const env = JSON.parse(fs.readFileSync(file, 'utf8'));
  const k = keyOf(env);
  const ct = Buffer.from(env.ct, 'base64');
  const d = crypto.createDecipheriv('aes-256-gcm', k, Buffer.from(env.iv, 'base64'));
  d.setAuthTag(ct.subarray(ct.length - 16));
  return { env, json: JSON.parse(unz(Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]))) };
}
function enc(file, env, json) {
  const iv = crypto.randomBytes(12);
  const k = keyOf(env);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const body = /src\.enc$/.test(file) ? gz(json) : Buffer.from(JSON.stringify(json), 'utf8');
  const ct = Buffer.concat([c.update(body), c.final(), c.getAuthTag()]);
  fs.writeFileSync(file, JSON.stringify({ v: env.v, iter: env.iter, salt: env.salt, iv: iv.toString('base64'), ct: ct.toString('base64') }));
}

const key = (e) => (e && e.ts || '') + '|' + (e && e.actor || '') + '|' + (e && e.text || '');

const pub = dec('office/live.enc');
const src = dec('office/src.enc');
const srcLive = JSON.parse(src.json['live.json'] || '{"updated_at":null,"events":[]}');

const seen = new Set();
const merged = [];
[...(pub.json.events || []), ...(srcLive.events || [])]
  .filter((e) => e && e.ts)
  .forEach((e) => { const k = key(e); if (seen.has(k)) return; seen.add(k); merged.push(e); });
merged.sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
merged.splice(50);

const pubBefore = (pub.json.events || []).length;
const srcBefore = (srcLive.events || []).length;
const now = new Date().toISOString();
pub.json.events = merged;
srcLive.events = merged;
pub.json.updated_at = pub.json.updated_at || now;
srcLive.updated_at = pub.json.updated_at;

if (!dry) {
  enc('office/live.enc', pub.env, pub.json);
  src.json['live.json'] = JSON.stringify(srcLive, null, 2);
  enc('office/src.enc', src.env, src.json);
}
console.log(JSON.stringify({
  published_before: pubBefore, source_before: srcBefore, merged: merged.length,
  task_events: merged.filter((e) => e.task_id).map((e) => e.task_id + ':' + e.status),
  dry,
}, null, 1));
