#!/usr/bin/env node
// Copy only the public channel site into the Cloudflare Pages output tree.
import {cpSync, mkdirSync, readdirSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=join(root,'dist');
rmSync(out,{recursive:true,force:true});
mkdirSync(out,{recursive:true});
const rootAssets=/^(?:(?:404|about|blog|community|contact|copyright|games|index|playlists|privacy|socials|terms|videos)\.html|(?:styles|enhance|pages)\.css|(?:app|config|lang|redirect-old-host|sw|lang-pages\.[a-z]{2})\.js|_redirects|manifest\.webmanifest|robots\.txt|sitemap\.xml)$/;
function copy(path){cpSync(join(root,path),join(out,path),{recursive:true});}
for (const entry of readdirSync(root)) if(rootAssets.test(entry)) copy(entry);
for (const entry of readdirSync(join(root,'assets'),{withFileTypes:true})) if(entry.isFile() && /\.(?:png|jpe?g|webp|svg|mp4)$/i.test(entry.name)) copy('assets/'+entry.name);
for (const path of ['assets/i18n-pages.json','bot','comments','data/posts-i18n.js','data/videos.json','v3']) copy(path);
