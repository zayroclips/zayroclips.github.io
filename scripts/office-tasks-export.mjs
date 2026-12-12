#!/usr/bin/env node
/* office-tasks-export — generates office/tasks.json FROM office-db.enc.
   One-way: the DB is the source, tasks.json is a build artefact. Never the
   other way round. Run from the repo root with OFFICE_PASS set.

   Usage:  OFFICE_PASS=… node scripts/office-tasks-export.mjs [--dry]
*/
import fs from 'fs'; import crypto from 'crypto';
const pw = process.env.OFFICE_PASS;
if (!pw) { console.error('OFFICE_PASS is required (office passcode)'); process.exit(1); }
const dry = process.argv.includes('--dry');
const html = fs.readFileSync('office/index.html','utf8');
const SALT = Buffer.from(html.match(/SALT=B\("([^"]+)"\)/)[1],'base64');
const ITER = Number(html.match(/ITER=(\d+)/)[1]);
const env = JSON.parse(fs.readFileSync('office/office-db.enc','utf8'));
const d = crypto.createDecipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw,SALT,ITER,32,'sha256'), Buffer.from(env.iv,'base64'));
const ct = Buffer.from(env.ct,'base64'); d.setAuthTag(ct.subarray(ct.length-16));
const db = JSON.parse(Buffer.concat([d.update(ct.subarray(0,ct.length-16)),d.final()]).toString('utf8'));

const people = new Map((db.people||[]).map(p => [p.id, p.name]));
const depts = new Map((db.departments||[]).map(x => [x.id, x.name]));

const tasks = (db.tasks||[]).map(t => {
  const closedAt = t.doneAt || (t.status === 'done' ? t.updated_at : null) || null;
  const state = closedAt ? 'done' : (t.status === 'blocked' ? 'blocked' : 'doing');
  const row = {
    id: t.id,
    title: t.title,
    owner: people.get(t.owner) || t.ownerLabel || t.owner || '',
    dept: depts.get(t.dept) || t.dept || '',
    state,
    note: t.output || ''
  };
  if (t.createdAt) row.createdAt = t.createdAt;
  if (closedAt) row.closedAt = closedAt;
  return row;
});

const out = {
  generatedAt: new Date().toISOString(),
  source: 'office/office-db.enc',
  counts: {
    total: tasks.length,
    doing: tasks.filter(t => t.state === 'doing').length,
    blocked: tasks.filter(t => t.state === 'blocked').length,
    done: tasks.filter(t => t.state === 'done').length
  },
  tasks
};
if (dry) { console.log(JSON.stringify(out.counts), tasks.slice(0,2)); }
else { fs.writeFileSync('office/tasks.json', JSON.stringify(out, null, 2) + '\n'); console.log('wrote office/tasks.json', JSON.stringify(out.counts)); }
