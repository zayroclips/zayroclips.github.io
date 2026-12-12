#!/usr/bin/env node
/* بيبني bench.html كملف واحد: بيحط كود diag.js جوه bench.src.html */
'use strict';
const fs = require('fs');
const path = require('path');
const diag = fs.readFileSync(path.join(__dirname, 'diag.js'), 'utf8');
const src = fs.readFileSync(path.join(__dirname, 'bench.src.html'), 'utf8');
const marker = '/*__DIAG__*/';
if (!src.includes(marker)) { console.error('العلامة ' + marker + ' مش موجودة في bench.src.html'); process.exit(1); }
const out = src.replace(marker, () => diag);
fs.writeFileSync(path.join(__dirname, 'bench.html'), out);
console.log('bench.html: ' + out.length + ' بايت');
