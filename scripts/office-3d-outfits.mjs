import fs from 'fs'; import crypto from 'crypto';
import { unz, gz, detIv, writeIfChanged } from './office-src-codec.mjs';
const pw = process.env.OFFICE_PASS;
if (!pw) { console.error('OFFICE_PASS is required (office passcode)'); process.exit(1); }
const h0 = fs.readFileSync('office/index.html','utf8');
const SALT = Buffer.from(h0.match(/SALT=B\("([^"]+)"\)/)[1],'base64');
const IV = Buffer.from(h0.match(/IV=B\("([^"]+)"\)/)[1],'base64');
const ITER = Number(h0.match(/ITER=(\d+)/)[1]);
const CT = Buffer.from(h0.match(/CT=B\("([^"]+)"\)/)[1],'base64');
const k = crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256');
const d = crypto.createDecipheriv('aes-256-gcm',k,IV); d.setAuthTag(CT.subarray(CT.length-16));
let inner = Buffer.concat([d.update(CT.subarray(0,CT.length-16)),d.final()]).toString('utf8');
if (!inner.includes('__maxW')) { console.log('v61 label fix missing'); process.exit(1); }
const NEWOUT = `var OUTFITS = {
    'p-owner':   { top: '#2f6bff', shirt: '#f2f6ff' },
    'p-admin':   { top: '#20242e', shirt: '#dfe8f5' },
    'p-mahmoud': { top: '#00b3a4', shirt: '#eef4fb' },
    'p-sameh':   { top: '#8a2be2', shirt: '#c9c9d2' },
    'p-speed':   { top: '#ff7a18', shirt: '#f6e7d6' },
    'p-youssef': { top: '#d81e5b', shirt: '#f0e6ea' },
    'p-sophia':  { top: '#ff2d95', shirt: '#f4e9f2' },
    'p-mortada': { top: '#2e9e3f', shirt: '#e9f1ea' },
    'p-shaer':   { top: '#b8860b', shirt: '#e6ecf7' },
    'p-refaat':  { top: '#e0b000', shirt: '#f1ece1' },
    'p-abdou':   { top: '#00c2ff', shirt: '#e4eef6' },
    'p-karim':   { top: '#7bd821', shirt: '#e9edf6' },
    'p-mina':    { top: '#8c8c99', shirt: '#f2f2f6' },
    'p-tarek':   { top: '#a05a2c', shirt: '#dfe4ec' },
    'p-ameen':   { top: '#0b5f8a', shirt: '#e8e8ee' },
    'p-huda':    { top: '#7ee7c7', shirt: '#e7efe9' },
    'p-kyrillos':{ top: '#8fbc5a', shirt: '#eef0f4' }
  };
  `;
const a = inner.indexOf('var OUTFITS = {'), b = inner.indexOf('function humanAvatar(p, idx)');
if (a < 0 || b < 0) { console.log('outfits block not found'); process.exit(1); }
inner = inner.slice(0, a) + NEWOUT + inner.slice(b);
const OLDTINT = `          o.material.color = new THREE.Color(of.top).lerp(tint || new THREE.Color(0xffffff), 0.30).lerp(new THREE.Color(0xffffff), 0.24);`;
const NEWTINT = `          o.material.color = new THREE.Color(of.top).lerp(tint || new THREE.Color(0xffffff), 0.06).lerp(new THREE.Color(0xffffff), 0.10);`;
if (inner.split(OLDTINT).length - 1 !== 1) { console.log('tint line count bad'); process.exit(1); }
inner = inner.replace(OLDTINT, NEWTINT);
const OLDACC = `    var accent = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.30, 0.02),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(C.deptColor(p.dept)), emissive: new THREE.Color(C.deptColor(p.dept)), emissiveIntensity: 0.35, roughness: 0.6 }));
    accent.position.set(0, wantH * 0.70, 0.13);
    obj.add(accent);`;
const NEWACC = `    var __dc = new THREE.Color(C.deptColor(p.dept));
    var plate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.17, 0.03),
      new THREE.MeshStandardMaterial({ color: __dc, emissive: __dc, emissiveIntensity: 0.7, roughness: 0.45 }));
    plate.position.set(0, wantH * 0.66, 0.135);
    obj.add(plate);
    var strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xf2f6ff, emissive: 0xf2f6ff, emissiveIntensity: 0.3, roughness: 0.7 }));
    strap.position.set(0, wantH * 0.80, 0.125);
    obj.add(strap);`;
if (inner.split(OLDACC).length - 1 !== 1) { console.log('accent block count bad'); process.exit(1); }
inner = inner.replace(OLDACC, NEWACC);
const iv2 = detIv(crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), Buffer.from(inner,'utf8'));
const c2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), iv2);
const ct2 = Buffer.concat([c2.update(Buffer.from(inner,'utf8')),c2.final(),c2.getAuthTag()]);
const h = h0.replace(/IV=B\("[^"]+"\)/,'IV=B("'+iv2.toString('base64')+'")').replace(/CT=B\("[^"]+"\)/,'CT=B("'+ct2.toString('base64')+'")');
writeIfChanged('office/index.html', h);
fs.writeFileSync('/tmp/inner_v62.html', inner);
const env = JSON.parse(fs.readFileSync('office/src.enc','utf8'));
const sk = crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256');
const sd = crypto.createDecipheriv('aes-256-gcm',sk,Buffer.from(env.iv,'base64'));
const sct = Buffer.from(env.ct,'base64'); sd.setAuthTag(sct.subarray(sct.length-16));
const B = JSON.parse(unz(Buffer.concat([sd.update(sct.subarray(0,sct.length-16)),sd.final()])));
B['index.html'] = inner;
const iv3 = detIv(crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256'), gz(B));
const sc2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,Buffer.from(env.salt,'base64'),env.iter,32,'sha256'), iv3);
const sct2 = Buffer.concat([sc2.update(gz(B)),sc2.final(),sc2.getAuthTag()]);
writeIfChanged('office/src.enc', JSON.stringify({v:env.v,iter:env.iter,salt:env.salt,iv:iv3.toString('base64'),ct:sct2.toString('base64')}));
let sw = fs.readFileSync('sw.js','utf8');
sw = sw.replace(/const VERSION = "[^"]+"/, 'const VERSION = "2026-12-12-v62-1"');
fs.writeFileSync('sw.js', sw);
console.log('v62 built | inner', inner.length, '| plate:', inner.includes('0.26, 0.17, 0.03'), '| tint:', inner.includes('0.06).lerp(new THREE.Color(0xffffff), 0.10)'), '| sw:', (sw.match(/const VERSION = "([^"]+)"/)||[])[1]);
