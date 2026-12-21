#!/usr/bin/env node
import { detIv, writeIfChanged } from './office-src-codec.mjs';
/* office-db-apply-live-tasks — folds the live 30-task inventory into office-db.enc:
   the four departments and the one person it references that the DB did not know,
   then the tasks themselves. The DB stays the single source; tasks.json is
   regenerated from it by office-tasks-export.mjs.
   Run from the repo root with OFFICE_PASS set. */
import fs from 'fs'; import crypto from 'crypto';
const pw = process.env.OFFICE_PASS;
if (!pw) { console.error('OFFICE_PASS is required'); process.exit(1); }
const LIVE = process.argv[2] || '/tmp/live-tasks.json';
const html = fs.readFileSync('office/index.html','utf8');
const SALT = Buffer.from(html.match(/SALT=B\("([^"]+)"\)/)[1],'base64');
const ITER = Number(html.match(/ITER=(\d+)/)[1]);
const env = JSON.parse(fs.readFileSync('office/office-db.enc','utf8'));
const k = crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256');
const d = crypto.createDecipheriv('aes-256-gcm',k,Buffer.from(env.iv,'base64'));
const ct = Buffer.from(env.ct,'base64'); d.setAuthTag(ct.subarray(ct.length-16));
const db = JSON.parse(Buffer.concat([d.update(ct.subarray(0,ct.length-16)),d.final()]).toString('utf8'));
const live = JSON.parse(fs.readFileSync(LIVE,'utf8'));

const NEW_DEPTS = [
  {id:'marketing',  name:'التسويق',        nameEn:'Marketing',        color:'#f0a93b'},
  {id:'design',     name:'التصميم',        nameEn:'Design',           color:'#c77dff'},
  {id:'translation',name:'الترجمة',        nameEn:'Translation',      color:'#4cc9f0'},
  {id:'video',      name:'إنتاج الفيديو',   nameEn:'Video Production', color:'#ff6b9d'}
];
for (const nd of NEW_DEPTS) {
  if (!db.departments.some(x => x.id === nd.id)) {
    db.departments.push({color:nd.color, id:nd.id, name:nd.name, nameEn:nd.nameEn, rev:1, updated_at:new Date().toISOString()});
    console.log('dept added:', nd.id, nd.name);
  }
}
if (!db.people.some(p => p.id === 'p-sameh6')) {
  db.people.push({id:'p-sameh6', name:'سامح ٦', title:'مسؤول تطوير / Dev', dept:'dev', type:'ai',
    availability:'available', sample:true, color:'#7ee787', skin:'#d9a97a', height:1.76,
    resp:['تطوير Cairo Taxi والإصلاحات اليومية'], delivers:{to:'قسم التطوير', what:'إصدارات اللعبة'},
    lastUpdate:new Date().toISOString(), rev:1, updated_at:new Date().toISOString()});
  console.log('person added: p-sameh6 سامح ٦');
}

const DEPT_MAP = {'إنتاج الفيديو':'video','الأرشيف':'archive','الإدارة':'mgmt','الترجمة':'translation',
  'التسويق':'marketing','التصميم':'design','التطوير':'dev','الجودة':'qa','المنتجات':'products',
  'النشر والتوزيع':'publish','تكنولوجيا المعلومات':'it'};
const PEOPLE = new Map(db.people.map(p => [p.name, p.id]));
PEOPLE.set('سامح ٦', 'p-sameh6');

const now = new Date().toISOString();
db.tasks = live.map((t, i) => {
  const dept = DEPT_MAP[t.dept];
  if (!dept) { console.error('UNMAPPED DEPT:', t.dept); process.exit(1); }
  return {
    id: 'lt-' + (i + 1),
    title: t.title,
    project: 'live',
    dept,
    owner: PEOPLE.get(t.owner) || '',
    ownerLabel: PEOPLE.has(t.owner) ? '' : t.owner,
    due: null,
    status: t.state === 'blocked' ? 'blocked' : 'doing',
    doneAt: null,
    output: t.note || '',
    sample: false,
    createdAt: null,
    history: [],
    rev: 1,
    updated_at: now
  };
});
db.updated_at = now;

const iv2 = detIv(crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), Buffer.from(JSON.stringify(db),'utf8'));
const c2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), iv2);
const ct2 = Buffer.concat([c2.update(Buffer.from(JSON.stringify(db),'utf8')),c2.final(),c2.getAuthTag()]);
writeIfChanged('office/office-db.enc', JSON.stringify({v:env.v,iv:iv2.toString('base64'),ct:ct2.toString('base64')}));
console.log('db tasks:', db.tasks.length, '| depts:', db.departments.length, '| people:', db.people.length);
