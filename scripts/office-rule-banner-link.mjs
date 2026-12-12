#!/usr/bin/env node
/* office-rule-banner-link — keeps the /office/ rule banner as one line + a link
   to /rules.html instead of repeating the rule text (single source of truth).
   Run from the repo root with OFFICE_PASS set. */
import fs from 'fs'; import crypto from 'crypto';
const pw = process.env.OFFICE_PASS;
if (!pw) { console.error('OFFICE_PASS is required (office passcode)'); process.exit(1); }
const h0 = fs.readFileSync('office/index.html','utf8');
const SALT = Buffer.from(h0.match(/SALT=B\("([^"]+)"\)/)[1],'base64');
const IV = Buffer.from(h0.match(/IV=B\("([^"]+)"\)/)[1],'base64');
const ITER = Number(h0.match(/ITER=(\d+)/)[1]);
const CT = Buffer.from(h0.match(/CT=B\("([^"]+)"\)/)[1],'base64');
const d = crypto.createDecipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), IV);
d.setAuthTag(CT.subarray(CT.length-16));
let inner = Buffer.concat([d.update(CT.subarray(0,CT.length-16)),d.final()]).toString('utf8');

const start = inner.indexOf('<div class="office-rule-banner"');
const end = inner.indexOf('<h1 class="sr-only">');
if (start < 0 || end < 0 || end < start) { console.error('banner markers not found'); process.exit(1); }
const NEW = `<div class="office-rule-banner" role="note" aria-label="قاعدة المكتب / Office rule">
    <span class="orb-badge">⚠ قاعدة سارية / Active rule</span>
    <div class="orb-body">
      <p class="orb-ar">قاعدة المكتب السارية — النص الكامل وكل القواعد في <a class="orb-link" href="/rules.html">صفحة قواعد المكتب / Office Rules</a>.</p>
    </div>
  </div>
    `;
inner = inner.slice(0,start) + NEW + inner.slice(end);
const cssAnchor = '.office-rule-banner .orb-en2{font-size:12px;color:#f3c9c9}';
if (!inner.includes(cssAnchor)) { console.error('css anchor missing'); process.exit(1); }
inner = inner.replace(cssAnchor, cssAnchor + '\n  .office-rule-banner .orb-link{color:#ffb3b3;text-decoration:underline;text-underline-offset:2px;font-weight:600}');

const iv2 = crypto.randomBytes(12);
const c2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), iv2);
const ct2 = Buffer.concat([c2.update(Buffer.from(inner,'utf8')),c2.final(),c2.getAuthTag()]);
fs.writeFileSync('office/index.html', h0.replace(/IV=B\("[^"]+"\)/,'IV=B("'+iv2.toString('base64')+'")').replace(/CT=B\("[^"]+"\)/,'CT=B("'+ct2.toString('base64')+'")'));

const env = JSON.parse(fs.readFileSync('office/src.enc','utf8'));
const sk = crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256');
const sd = crypto.createDecipheriv('aes-256-gcm',sk,Buffer.from(env.iv,'base64'));
const sct = Buffer.from(env.ct,'base64'); sd.setAuthTag(sct.subarray(sct.length-16));
const B = JSON.parse(Buffer.concat([sd.update(sct.subarray(0,sct.length-16)),sd.final()]).toString('utf8'));
B['index.html'] = inner;
const iv3 = crypto.randomBytes(12);
const sc2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256'), iv3);
const sct2 = Buffer.concat([sc2.update(Buffer.from(JSON.stringify(B),'utf8')),sc2.final(),sc2.getAuthTag()]);
fs.writeFileSync('office/src.enc', JSON.stringify({v:env.v,iter:env.iter,salt:env.salt,iv:iv3.toString('base64'),ct:sct2.toString('base64')}));

let sw = fs.readFileSync('sw.js','utf8');
sw = sw.replace(/const VERSION = "[^"]+"/, 'const VERSION = "2026-12-12-v70-1"');
fs.writeFileSync('sw.js', sw);
console.log('v70: banner is one line + link, sw bumped');
