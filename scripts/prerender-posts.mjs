#!/usr/bin/env node
/* Bakes the blog into blog.html.
   The cards and the article text used to exist only after app.js ran, so a
   crawler, a link preview or a browser with JavaScript off saw an empty page.
   This writes the same list and the same article bodies into the HTML: the
   cards where the script would have put them, and the articles in a hidden
   block the reader never sees, because the page opens them in its own reader.
   English, like every other piece of static markup on the site; the edge
   rewrites the page for the other ten languages.
   Run it after config.js posts change. It is idempotent. */
import vm from 'node:vm';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const ctx = vm.createContext({window: {}});
vm.runInContext(readFileSync(root + 'config.js', 'utf8'), ctx);
const cfg = ctx.window.ZAYRO_CONFIG || ctx.ZAYRO_CONFIG || {};
const posts = Array.isArray(cfg.posts) ? cfg.posts : [];
if (!posts.length) {
  console.warn('prerender-posts: config.js carries no posts, blog.html left alone');
  process.exit(0);
}

const pick = (field, i) => {
  const v = posts[i] && posts[i][field];
  return v && typeof v === 'object' ? (v.en || '') : (v || '');
};

const cards = posts.map((p, i) =>
  '<a class="post-card" href="#post-' + (i + 1) + '" data-post="' + i + '">' +
    '<small>' + esc(p.tag || 'ZAYRO BLOG') + '</small>' +
    '<h3>' + esc(pick('title', i)) + '</h3>' +
    '<p>' + esc(pick('excerpt', i)) + '</p>' +
    '<span>READ ARTICLE ↗</span>' +
  '</a>').join('');

const articles = posts.map((p, i) => {
  const body = pick('body', i);
  const paras = (Array.isArray(body) ? body : [body])
    .filter((x) => x)
    .map((x) => '<p>' + esc(x) + '</p>').join('');
  return '<article id="post-' + (i + 1) + '">' +
      '<p class="eyebrow">' + esc(p.tag || 'ZAYRO BLOG') + '</p>' +
      '<h2>' + esc(pick('title', i)) + '</h2>' + paras +
    '</article>';
}).join('');

const block = '<!-- prerender-posts: the articles stay in the HTML for crawlers and for a\n' +
  '     browser without JavaScript; the page itself opens them in its reader. -->\n' +
  '      <div id="postArticles">' + articles + '</div>';

const file = root + 'blog.html';
let html = readFileSync(file, 'utf8');
const before = html;

/* The grid: everything between the opening tag and its closing tag. */
html = html.replace(/(<div class="post-grid[^"]*" id="postGrid">)[\s\S]*?(<\/div>\s*\n\s*<p class="feed-status" id="postStatus">)/,
  (m, open, tail) => open + cards + tail);

/* The article block: replaced when it is there, added after the status line when it is not. */
const existing = /\n\s*<!-- prerender-posts:[\s\S]*?<div id="postArticles"(?: hidden)?>[\s\S]*?<\/div>/;
if (existing.test(html)) {
  html = html.replace(existing, '\n      ' + block);
} else {
  html = html.replace(/(<p class="feed-status" id="postStatus"><\/p>)/, '$1\n      ' + block);
}

if (html === before) {
  console.log('prerender-posts: blog.html already carries ' + posts.length + ' articles');
} else {
  writeFileSync(file, html);
  console.log('prerender-posts: ' + posts.length + ' cards and ' + posts.length + ' articles written into blog.html');
}
