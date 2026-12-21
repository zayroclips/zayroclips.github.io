#!/usr/bin/env node
/* office-team-seed — الفريق والأقسام في المكتب بتتولّد من data/team-reports.json.

   القاعدة: الأسماء والأقسام والأدوار من الملف، مش من إيدي. السكربت بيقرا الملف،
   وبيحدّث people/departments جوه البذرة المشفّرة، وبيكتب نفس الحاجة في
   office-db.enc. أي حقل زيادة (skin, height, resp, delivers) بيتحفظ من البذرة
   القديمة بنفس الاسم — السكربت مبيخترعش بيانات.

   بيرفض ويكتب السبب لو: قسم في الملف مش موجود في الهيكل، أو قسم فضل من غير حد،
   أو حد في الملف مش ليه dept.

   الاستخدام: node scripts/office-team-seed.mjs [--dry]
*/
import fs from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { unz, detIv, writeIfChanged } from './office-src-codec.mjs';

const PASS_FILE = process.env.OFFICE_PASS_FILE || ((process.env.HOME || '/root') + '/.vault/zayroclips-github-io-office-72c7a4/password');
const pw = process.env.OFFICE_PASS || fs.readFileSync(PASS_FILE, 'utf8').trim();
const dry = process.argv.includes('--dry');
const SRC = 'data/team-reports.json';

const shell = fs.readFileSync('office/index.html', 'utf8');
const SALT = Buffer.from(/SALT=B\("([^"]+)"\)/.exec(shell)[1], 'base64');
const IV = Buffer.from(/IV=B\("([^"]+)"\)/.exec(shell)[1], 'base64');
const ITER = Number(/ITER=(\d+)/.exec(shell)[1]);
const CT = Buffer.from(/CT=B\("([^"]+)"\)/.exec(shell)[1], 'base64');
const outerKey = crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256');
const keyFor = (env) => (env.salt && env.iter) ? crypto.pbkdf2Sync(pw, Buffer.from(env.salt, 'base64'), env.iter, 32, 'sha256') : outerKey;

function decEnv(file) {
  const env = JSON.parse(fs.readFileSync(file, 'utf8'));
  const d = crypto.createDecipheriv('aes-256-gcm', keyFor(env), Buffer.from(env.iv, 'base64'));
  const ct = Buffer.from(env.ct, 'base64');
  d.setAuthTag(ct.subarray(ct.length - 16));
  return { env, text: unz(Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()])) };
}
function encEnv(file, env, text) {
  const body = /src\.enc$/.test(file) ? zlib.gzipSync(Buffer.from(text, 'utf8'), { level: 9 }) : Buffer.from(text, 'utf8');
  const iv = detIv(keyFor(env), body);
  const c = crypto.createCipheriv('aes-256-gcm', keyFor(env), iv);
  const ct = Buffer.concat([c.update(body), c.final(), c.getAuthTag()]);
  fs.writeFileSync(file + '.tmp', JSON.stringify({ ...env, iv: iv.toString('base64'), ct: ct.toString('base64') }));
  fs.renameSync(file + '.tmp', file);
}

const dec = crypto.createDecipheriv('aes-256-gcm', outerKey, IV);
dec.setAuthTag(CT.subarray(CT.length - 16));
let inner = Buffer.concat([dec.update(CT.subarray(0, CT.length - 16)), dec.final()]).toString('utf8');
const innerBefore = inner;
const dbEnv = decEnv('office/office-db.enc');
const db = JSON.parse(dbEnv.text);

function sliceArray(text, key) {
  const start = text.indexOf('\n  ' + key + ': [');
  if (start < 0) throw new Error('مفيش مصفوفة ' + key);
  const open = text.indexOf('[', start);
  let depth = 0, inStr = false, q = '', esc = false;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === q) inStr = false; continue; }
    if (c === '"' || c === "'") { inStr = true; q = c; continue; }
    if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') { depth--; if (depth === 0) return { open, close: i }; }
  }
  throw new Error('مصفوفة ' + key + ' مش مقفولة');
}
const grab = (key) => { const r = sliceArray(inner, key); return JSON.parse(inner.slice(r.open, r.close + 1)); };
const put = (key, arr) => { const r = sliceArray(inner, key); inner = inner.slice(0, r.open) + JSON.stringify(arr, null, 2) + inner.slice(r.close + 1); };

const depts = grab('departments');
const oldPeople = grab('people');
const src = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const team = src.team || [];
if (!team.length) throw new Error(SRC + ' فيه صفر أعضاء');

/* ---------- الأقسام: من الملف، والاسم العربي والإنجليزي من dept_ar/dept_en ---------- */
const now = new Date().toISOString();
const deptById = new Map(depts.map((d) => [d.id, d]));
/* قسم جديد في الملف ومش في الهيكل: بيتضاف بالاسم اللي في الملف */
const PALETTE = ['#68e4ed', '#ff4d9d', '#8b7bff', '#ff936d', '#ffd166', '#7ee787', '#4dd0e1', '#ffb86b'];
for (const m of team) {
  if (m.dept && !deptById.has(m.dept) && m.dept_ar) {
    const nd = { id: m.dept, name: m.dept_ar, nameEn: m.dept_en || m.dept, color: PALETTE[deptById.size % PALETTE.length], desc: m.note_ar || '', descEn: m.note_en || '', rev: 1, updated_at: now, by: 'عبده' };
    depts.push(nd); deptById.set(nd.id, nd);
  }
}
const seenDeptNames = new Map();
for (const m of team) {
  if (!m.dept) throw new Error('عضو من غير قسم في الملف: ' + m.name);
  if (!deptById.has(m.dept)) throw new Error(`قسم «${m.dept}» (${m.name}) مش في هيكل المكتب`);
  if (m.dept_ar) {
    if (seenDeptNames.has(m.dept) && seenDeptNames.get(m.dept) !== m.dept_ar) throw new Error('اسم القسم متضارب في الملف: ' + m.dept);
    seenDeptNames.set(m.dept, m.dept_ar);
  }
}
const usedDepts = new Set(team.map((m) => m.dept));
const nextDepts = depts.filter((d) => usedDepts.has(d.id)).map((d) => {
  const ar = seenDeptNames.get(d.id);
  if (!ar) return d;
  const en = (team.filter((m) => m.dept === d.id && m.dept_en)[0] || {}).dept_en || d.nameEn;
  if (d.name === ar && d.nameEn === en) return d;
  return { ...d, name: ar, nameEn: en, rev: (d.rev || 1) + 1, updated_at: now, by: 'عبده' };
});

/* ---------- الناس: من الملف، مع الحفاظ على الحقول الزيادة من البذرة ---------- */
const RENAME = { 'فادي': 'وكيل الرفع', 'ايلينا': 'نور' };
/* ids ثابتة للأسماء اللي خريطة المهام بتنادي عليها — لو اتغيّرت اللوحة هتقول «مش معروف» */
const IDMAP = { 'شاكر': 'p-shaker', 'سامح ٦': 'p-sameh6', 'فادي': 'p-uploader', 'نور': 'p-nour', 'ايلينا': 'p-nour', 'رامي': 'p-rami', 'هالة': 'p-hala', 'أولجا': 'p-olga', 'سعد': 'p-saad', 'المالك': 'p-owner' };   /* الاسم القديم في البذرة — الـid بيفضل زي ما هو */
const byName = new Map(oldPeople.map((p) => [p.name, p]));
Object.entries(RENAME).forEach(([now2, was]) => { const o = byName.get(was); if (o) byName.set(now2, o); });
const slug = (name) => 'p-' + crypto.createHash('sha1').update(String(name)).digest('hex').slice(0, 6);
const AVAIL = { working: 'available', idle: 'away', owner: 'available', busy: 'busy', away: 'away' };
const nextPeople = team.map((m, i) => {
  const old = byName.get(m.name) || {};
  const dept = nextDepts.filter((d) => d.id === m.dept)[0] || {};
  const title = m.role_en ? `${m.role_ar} / ${m.role_en}` : m.role_ar;
  return {
    ...old,
    id: old.id || IDMAP[m.name] || slug(m.name),
    name: m.name,
    title,
    dept: m.dept,
    depts: undefined,   /* القسم واحد من الملف — مفيش أقسام قديمة زيادة */
    type: m.status === 'owner' ? 'owner' : (old.type || 'ai'),
    availability: AVAIL[m.status] || old.availability || 'available',
    color: old.color || dept.color || '#68e4ed',
    sample: false,
    srcStatus: m.status || '',
    lastUpdate: old.lastUpdate || now,
    lastUpdateNote: m.note_ar || old.lastUpdateNote || '',
    rev: (old.rev || 1) + 1,
    updated_at: now,
    by: 'عبده'
  };
});
/* رئيس القسم: اللي كان معلّم قبل كده بيفضل، وبس لو لسه في نفس القسم */
const oldHeadById = new Map(oldPeople.filter((p) => p.head).map((p) => [p.id, true]));
/* رؤساء الأقسام: قايمة واحدة واضحة — أي حد برّاها بيتشال منه العلم */
const HEADS = new Set(['رفعت', 'رامي', 'هالة', 'ايلينا', 'أولجا']);
nextPeople.forEach((p) => {
  if (HEADS.has(p.name) || oldHeadById.get(p.id) && HEADS.has(p.name)) p.head = true;
  else delete p.head;
});

/* كل قسم لازم يبقى فيه حد */
const empty = nextDepts.filter((d) => !nextPeople.some((p) => p.dept === d.id)).map((d) => d.id);
if (empty.length) throw new Error('أقسام من غير حد في الملف: ' + empty.join(', '));

put('departments', nextDepts);
put('people', nextPeople);
/* dataRev من الملف — من غيره الأجهزة اللي فاتحة المكتب مش هتاخد الفريق الجديد */
const rev = 'team-' + crypto.createHash('sha1').update(JSON.stringify(nextPeople.map((p) => [p.id, p.name, p.dept, p.title, p.head ? 1 : 0])) + JSON.stringify(nextDepts.map((d) => [d.id, d.name]))).digest('hex').slice(0, 10);
const revRe = /dataRev: '[^']*'/;
if (!revRe.test(inner)) throw new Error('مفيش dataRev في البذرة');
inner = inner.replace(revRe, "dataRev: '" + rev + "'");
const changed = inner !== innerBefore;

console.log(JSON.stringify({
  dry, changed, file: SRC, updated_at: src.updated_at,
  members: nextPeople.length, depts: nextDepts.length, rev,
  added: nextPeople.filter((p) => !byName.has(p.name)).map((p) => p.name),
  removed: oldPeople.filter((p) => !team.some((m) => m.name === p.name) && !Object.values(RENAME).includes(p.name)).map((p) => p.name),
  heads: nextPeople.filter((p) => p.head).map((p) => p.name)
}, null, 1));
if (!changed || dry) process.exit(0);

const iv2 = detIv(outerKey, Buffer.from(inner, 'utf8'));
const c2 = crypto.createCipheriv('aes-256-gcm', outerKey, iv2);
const ct2 = Buffer.concat([c2.update(Buffer.from(inner, 'utf8')), c2.final(), c2.getAuthTag()]);
writeIfChanged('office/index.html', shell
  .replace(/IV=B\("[^"]+"\)/, 'IV=B("' + iv2.toString('base64') + '")')
  .replace(/CT=B\("[^"]+"\)/, 'CT=B("' + ct2.toString('base64') + '")'));

const srcEnc = decEnv('office/src.enc');
const B = JSON.parse(srcEnc.text);
B['index.html'] = inner;
encEnv('office/src.enc', srcEnc.env, JSON.stringify(B));

db.departments = nextDepts;
db.people = nextPeople;
db.updated_at = now;
encEnv('office/office-db.enc', dbEnv.env, JSON.stringify(db));
console.log('inner + src.enc + office-db.enc updated from ' + SRC);
