#!/usr/bin/env node
import { detIv } from './office-src-codec.mjs';
// Run from the repo root with OFFICE_PASS set and a current todo export path.
import fs from 'node:fs';
import crypto from 'node:crypto';
const [source] = process.argv.slice(2);
if (!source || !process.env.OFFICE_PASS) throw new Error('Usage: set OFFICE_PASS and pass the todo export path');
const data = JSON.parse(fs.readFileSync(source, 'utf8'));
if (!Array.isArray(data.todos) || !Number.isFinite(Date.parse(data.updated_at))) throw new Error('Invalid todo export');
const todos = data.todos.map(({ title, section, status, owner }) => {
  if (typeof title !== 'string' || !title.trim() || typeof section !== 'string' || !section.trim() || status !== 'open' || !['user', 'agent', 'world'].includes(owner)) throw new Error('Invalid open todo');
  return { title, section, status, needsYou: owner === 'user' };
});
const html = fs.readFileSync('office/index.html', 'utf8');
const salt = Buffer.from(html.match(/SALT=B\("([^"]+)"\)/)[1], 'base64');
const iter = Number(html.match(/ITER=(\d+)/)[1]);
const key = crypto.pbkdf2Sync(process.env.OFFICE_PASS, salt, iter, 32, 'sha256');
const iv = detIv(key, JSON.stringify({ updated_at: data.updated_at, todos }));
const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
const ct = Buffer.concat([cipher.update(JSON.stringify({ updated_at: data.updated_at, todos }), 'utf8'), cipher.final(), cipher.getAuthTag()]);
const envelope = JSON.stringify({ iv: iv.toString('base64'), ct: ct.toString('base64') });
fs.writeFileSync('office/tasks-live.enc.tmp', envelope);
fs.renameSync('office/tasks-live.enc.tmp', 'office/tasks-live.enc');
console.log(JSON.stringify({ total: todos.length, needsYou: todos.filter(t => t.needsYou).length, sections: [...new Set(todos.map(t => t.section))] }));
