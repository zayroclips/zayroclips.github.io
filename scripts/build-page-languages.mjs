#!/usr/bin/env node
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root = new URL('../', import.meta.url);
const read = process.argv.includes('--staged')
  ? f => execFileSync('git',['show',':'+f],{cwd:fileURLToPath(root),encoding:'utf8'})
  : f => readFileSync(new URL(f,root),'utf8');
const c=vm.createContext({window:{}});
vm.runInContext(read('lang.js'),c);
for (const code of ['en','ar','es','pt','de','hi','id','ja','fr','it','ru']) vm.runInContext(read('lang-pages.'+code+'.js'),c);
const target = new URL('assets/i18n-pages.json',root);
const output = JSON.stringify(c.window.ZAYRO_I18N)+'\n';
if (process.argv.includes('--check')) {
  if (readFileSync(target,'utf8') !== output) throw new Error('Rebuild the language bundle before publishing');
} else writeFileSync(target,output);
