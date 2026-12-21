const SITE = 'https://zayroclips.pages.dev';
/* Filled from config.js on each request that renders a page. */
let HERO_SKIP = [];
const LANGS = ['en', 'ar', 'es', 'pt', 'de', 'hi', 'id', 'ja', 'fr', 'it', 'ru'];
const META = { '/': 'Home', '/videos': 'Videos', '/playlists': 'Playlists', '/games': 'Games', '/blog': 'Blog', '/community': 'Community', '/socials': 'Socials', '/about': 'About', '/contact': 'Contact', '/privacy': 'Privacy', '/terms': 'Terms', '/copyright': 'Copyright' };
const pickLang = (header) => {
  const parts = header.split(',').map((part) => {
    const [tag, q] = part.trim().split(';q=');
    return { tag: String(tag || '').toLowerCase(), q: q ? Number(q) : 1 };
  }).filter((p) => p.tag).sort((a, b) => b.q - a.q);
  for (const { tag } of parts) {
    const base = tag.split('-')[0];
    if (LANGS.includes(base)) return base;
  }
  return 'en';
};
const pagePath = (p) => p === '/index.html' ? '/' : p.replace(/\.html$/, '');
const urlFor = (path, lang) => SITE + path + (lang === 'en' ? '' : '?lang=' + lang);
const LOCALE = { en: 'en_US', ar: 'ar_AR', es: 'es_ES', pt: 'pt_BR', de: 'de_DE', hi: 'hi_IN', id: 'id_ID', ja: 'ja_JP', fr: 'fr_FR', it: 'it_IT', ru: 'ru_RU' };
const rtl = (s, lang) => lang === 'ar' ? s.replace(/↗/g, '↖').replace(/↘/g, '↙').replace(/→/g, '←') : s;
/* The clip count follows the language's own plural rule, the same rule app.js
   clipsCount() uses. Arabic says one and two with the word alone, 3-10 take
   مقاطع and 11+ take مقطعًا, so a badge never reads "2 مقطعان" or "35 مقاطع". */
const clipCountText = (n, lang, strings) => {
  const word = (key, fallback) => (strings[lang] && strings[lang][key]) || fallback;
  if (lang === 'ar') {
    if (n === 1) return word('clipsWordOne', 'مقطع') + ' واحد';
    if (n === 2) return word('clipsWordTwo', 'مقطعان');
    if (n >= 11) return n + ' ' + word('clipsWordMany', 'مقطعًا');
    return n + ' ' + word('clipsWordFew', 'مقاطع');
  }
  return n + ' ' + word('clipsWord', 'CLIPS');
};
const htmlAttr = (s) => s.replace(/[&"<>]/g, c => ({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'}[c]));

/* ---------- server-rendered video library ----------
   The pages build their cards with JavaScript, so a crawler or a link preview
   that does not run JS saw an empty grid. The feed the site already publishes
   (data/videos.json, rewritten by the upload sync) is rendered into the HTML
   here, at the edge, so the markup carries the same 49 clips the browser shows.
   The runtime still replaces the grid when it boots, so nothing goes stale. */
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const thumbFor = (id) => 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/hqdefault.jpg';
const small_thumbFor = (id) => 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/mqdefault.jpg';
const dayLabel = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10); };
const gameOf = (v) => {
  const g = String(v.game || '').toLowerCase();
  if (g.includes('gta')) return 'GTA VI';
  if (g.includes('fortnite')) return 'Fortnite';
  if (g.includes('minecraft')) return 'Minecraft';
  if (g.includes('ai')) return 'AI Video';
  const s = String(v.title || '').toLowerCase();
  if (/gta|grand theft|lucia/.test(s)) return 'GTA VI';
  if (/fortnite/.test(s)) return 'Fortnite';
  if (/minecraft/.test(s)) return 'Minecraft';
  if (/\bai\b|generated|cinematic/.test(s)) return 'AI Video';
  return 'Other';
};
const compactNum = (n) => { try { return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(n)); } catch { return String(n); } };
function cardHtml(v, label, words) {
  const id = String(v.videoId || '');
  const title = String(v.title || 'Gaming moment');
  const when = dayLabel(v.publishedAt);
  const shortWord = (words && words.shorts) || 'SHORTS';
  const longWord = (words && words.video) || 'VIDEO';
  const type = String(v.type || 'SHORTS') === 'LONG' ? longWord : shortWord;
  const viewsWord = (words && words.views) || 'VIEWS';
  const noneWord = (words && words.none) || 'WATCH MOMENT';
  /* One view is a view, and two views are two of them: the card asks the page's
     plural function so ru reads просмотр / просмотра / просмотров instead of one
     form for every number. */
  const viewOne = (words && words.viewsOne) || 'VIEW';
  const viewFor = (n) => (words && words.viewsFor) ? words.viewsFor(n) : (n === 1 ? viewOne : viewsWord);
  const views = typeof v.views === 'number' ? compactNum(v.views) + ' ' + viewFor(v.views) : noneWord;
  return '<article class="clip-card">'
    + '<a class="clip-thumb" href="https://www.youtube.com/watch?v=' + esc(id) + '" target="_blank" rel="noopener" aria-label="' + esc((words && words.watchOn) ? words.watchOn.replace('{title}', title) : ('Watch ' + title + ' on YouTube')) + '">'
    + '<img loading="lazy" width="480" height="360" src="' + esc(thumbFor(id)) + '" srcset="' + esc(small_thumbFor(id)) + ' 320w, ' + esc(thumbFor(id)) + ' 480w" sizes="(max-width:720px) 92vw, 360px" alt="' + esc(title) + '">'
    + '<i class="play" aria-hidden="true">▶</i><small>' + esc(type) + '</small>'
    + '</a>'
    + '<span class="clip-info"><small>' + esc(label ? label(v) : gameOf(v)) + (when ? ' · ' + esc(when) : '') + '</small>'
    + '<strong>' + esc(title) + '</strong>'
    + '<span class="clip-foot"><span class="clip-views">' + esc(views) + '</span>'
    + '<a href="https://www.youtube.com/watch?v=' + esc(id) + '" target="_blank" rel="noopener">YOUTUBE ↗</a></span>'
    + '</span></article>';
}
/* The hero skip list lives in config.js so one file owns it. */
async function readHeroSkip(context, url) {
  try {
    const r = await context.env.ASSETS.fetch(new Request(new URL('/config.js', url.origin)));
    if (!r.ok) return [];
    const m = (await r.text()).match(/heroSkip:\s*\[([^\]]*)\]/);
    return m ? [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]) : [];
  } catch { return []; }
}

/* When the feed is missing, broken or empty, the numbers must still be there for
   a crawler or a browser with JavaScript off. config.js already carries the
   last set of numbers the upload sync wrote, so read that and render it. */
async function readStatsFallback(context, url) {
  try {
    const r = await context.env.ASSETS.fetch(new Request(new URL('/config.js', url.origin)));
    if (!r.ok) return null;
    const src = await r.text();
    const block = src.match(/statsFallback:\s*\{([^}]*)\}/);
    if (!block) return null;
    const grab = (k) => {
      const m = block[1].match(new RegExp(k + '\\s*:\\s*"?([^",}]+)"?'));
      return m ? m[1].trim() : null;
    };
    const num = (v) => (v === null || v === 'null' || v === '' ? null : Number(v));
    const stats = { subscribers: num(grab('subscribers')), views: num(grab('views')), videos: num(grab('videos')) };
    if (stats.subscribers === null && stats.views === null && stats.videos === null) return null;
    return { ...stats, asOf: grab('asOf') || null };
  } catch { return null; }
}

const shortTitle = (text, max) => {
  const t = String(text || '').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return (space > max * 0.5 ? cut.slice(0, space) : cut).trim() + '…';
};

/* The hero never shows a clip whose cover is missing, grey or reused, and it
   honours the skip list in config.js. The reason is written into the markup. */
function heroPick(list) {
  const skip = (HERO_SKIP || []).map(String);
  const skipped = [];
  for (const v of list) {
    if (!v || !v.videoId) continue;
    if (skip.includes(String(v.videoId))) { skipped.push(v.videoId + ':hero-skip'); continue; }
    if (v.thumbOk === false) { skipped.push(v.videoId + ':' + (v.thumbNote || 'thumb')); continue; }
    return { v, skipped };
  }
  return { v: list[0], skipped };
}

/* The newest clip in the hero: a stranger should see a clip before a subscribe
   button. Same markup the runtime builds, so nothing shifts when JS boots. */
function heroClipHtml(v, lang, strings) {
  const id = String(v.videoId || '');
  const title = String(v.title || '');
  const when = dayLabel(v.publishedAt);
  const game = gameOf(v);
  const gameText = game === 'AI Video' ? ((strings[lang] && strings[lang].pollAiVideo) || game) : game;
  const meta = [gameText, when].filter(Boolean).join(' · ');
  const play = (strings[lang] && strings[lang].watchMoment) || 'WATCH MOMENT ↗';
  /* The frame follows the source: a Short ships a vertical poster, a long video
     a 16:9 one. A Short whose poster is missing has no vertical frame to fill, so
     it takes the 16:9 cover instead of pointing at a file that answers 404. */
  const poster = String(v.type || 'SHORTS') !== 'LONG' && v.posterOk !== false;
  return '<img alt="' + esc(title) + '" width="' + (poster ? 720 : 1280) + '" height="' + (poster ? 1280 : 720) + '" loading="eager" src="' + esc(poster ? posterThumbFor(id) : bigThumbFor(id)) + '">'
    + '<i class="play" aria-hidden="true">▶</i>'
    + '<span class="hero-clip-meta"><small>' + esc(meta) + '</small><strong>' + esc(shortTitle(title, 64)) + '</strong></span>';
}
const bigThumbFor = (id) => 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/maxresdefault.jpg';
/* The untouched vertical poster of a Short; maxresdefault pads it into a 16:9
   canvas and the padding shows as empty strips in a portrait frame. */
const posterThumbFor = (id) => 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/oar2.jpg';
/* The live feed first; if it is missing or broken in a deploy, the snapshot the
   upload sync keeps next to it, so a page never renders an empty library. */
async function readFeed(context, url) {
  for (const path of ['/data/videos.json']) {
    try {
      const r = await context.env.ASSETS.fetch(new Request(new URL(path, url.origin)));
      if (!r.ok) continue;
      const data = await r.json();
      if (data && Array.isArray(data.videos) && data.videos.length) return data;
    } catch { /* try the next source */ }
  }
  return null;
}

export const onRequest = async (context) => {
  const url = new URL(context.request.url);
  let assetPath;
  try { assetPath = decodeURIComponent(url.pathname).replace(/\\/g, '/').replace(/\/+/g, '/'); }
  catch { assetPath = '/_data/'; }
  // Also block removed paths while Pages' old-asset cache can still hold them.
  if (/^\/(?:rules(?:\.html)?|office|office-src|reports|scripts|tools|build|tests|_data|assets\/models)(?:\/|$)/i.test(assetPath)
      || /^\/(?:data\/(?:team-reports|todos_export|reports_src|office-task-map)\.json|README\.md|package\.json|test\.sh)$/i.test(assetPath)
      || /(?:^|\/)\.[^/]+/.test(assetPath)) {
    return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
  }
  const response = await context.next();
  const path = pagePath(url.pathname);
  if (!Object.hasOwn(META, path) || response.status !== 200 || !response.headers.get('content-type')?.includes('text/html')) return response;
  const requested = url.searchParams.get('lang');
  /* A URL with ?lang= always wins, so links and crawlers stay unambiguous.
     Without it, the visitor's browser decides: an Arabic phone in Cairo lands
     on the Arabic page instead of an English one they have to switch. */
  const lang = LANGS.includes(requested) ? requested : pickLang(context.request.headers.get('accept-language') || '');
  const strings = lang === 'en' ? {} : await context.env.ASSETS.fetch(new Request(new URL('/assets/i18n-pages.json', url.origin))).then(r => {
    if (!r.ok) throw new Error('Missing language strings');
    return r.json();
  });
  if (lang !== 'en' && !strings[lang]) throw new Error('Missing requested language');
  const translate = key => key && strings[lang]?.[key] ? rtl(strings[lang][key], lang) : '';
  /* The clip grid, the clip count and the channel numbers are rendered into the
     HTML here, so a crawler, a link preview or a browser with JavaScript off
     sees the same library the runtime shows. */
  let cards = '', clipCount = '', stats = null, statsDate = '', itemList = '', heroClip = '', heroId = '', heroSkipped = '', heroType = 'SHORTS';
  if (path === '/' || path === '/videos') {
    const feed = await readFeed(context, url);
    if (feed && Array.isArray(feed.videos)) {
      const list = feed.videos
        .filter(v => v && v.videoId && (!v.publishedAt || new Date(v.publishedAt).getTime() <= Date.now()))
        .sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0));
      const shown = path === '/videos' ? list : list.slice(0, 4);
      if (shown.length) {
        /* One name for a category everywhere: the same word the poll chips use. */
        const gameLabel = (v) => { const g = gameOf(v); return g === 'AI Video' ? (translate('pollAiVideo') || g) : g; };
        const words = {
          views: translate('viewsLabel') || 'VIEWS',
          viewsOne: translate('viewsLabelOne') || translate('viewsLabel') || 'VIEW',
          /* Same keys and the same rule as app.js viewsWord(). */
          viewsFor: (n) => {
            let cat = 'other';
            try { cat = new Intl.PluralRules(lang).select(n); } catch (e) { /* keep the plural form */ }
            if (n === 0 && translate('viewsWordZero')) cat = 'zero';
            const key = 'viewsWord' + cat.charAt(0).toUpperCase() + cat.slice(1);
            return translate(key) || (n === 1 && translate('viewsLabelOne')) || translate('viewsWordOther') || translate('viewsLabel') || 'VIEWS';
          },
          none: translate('watchMoment') || 'WATCH MOMENT',
          shorts: translate('typeShorts') || 'SHORTS',
          video: translate('typeLong') || 'VIDEO',
          watchOn: translate('watchOnYouTube')
        };
        cards = shown.map((v) => cardHtml(v, gameLabel, words)).join('');
        clipCount = clipCountText(shown.length, lang, strings);
      }
      if (path === '/' && list.length) {
        HERO_SKIP = await readHeroSkip(context, url);
        const pick = heroPick(list);
        heroClip = heroClipHtml(pick.v, lang, strings);
        heroId = String(pick.v.videoId || '');
        heroSkipped = pick.skipped.join(' ');
        heroType = String(pick.v.type || 'SHORTS') === 'LONG' ? 'LONG' : 'SHORTS';
      }
      stats = feed.channel || null;
      statsDate = feed.statsUpdatedAt || feed.updatedAt || '';
      if (path === '/videos' && list.length) {
        itemList = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'ZAYRO CLIPS Gaming Shorts',
          numberOfItems: shown.length,
          itemListElement: shown.map((v, i) => ({
            '@type': 'ListItem', position: i + 1,
            name: String(v.title || ''),
            url: 'https://www.youtube.com/watch?v=' + v.videoId
          }))
        }).replace(/</g, "\\u003c");
      }
    }
  }
  /* No feed numbers (broken, empty or missing file): the saved ones still print. */
  if (!stats) {
    const saved = await readStatsFallback(context, url);
    if (saved) { stats = saved; statsDate = saved.asOf || statsDate; }
  }
  const canonical = urlFor(path, lang);  const alternates = [...LANGS, 'x-default'].map(locale => '<link rel="alternate" hreflang="'+locale+'" href="'+urlFor(path, locale === 'x-default' ? 'en' : locale)+'">').join('\n');
  const rw = new HTMLRewriter()
    .on('head', { element(e) { e.append('\n'+alternates+'\n' + (itemList ? '<script type="application/ld+json">'+itemList+'</script>' : '') + '\n', { html:true }); } })
    .on('#clipGrid', { element(e) { if (cards) e.setInnerContent(cards, { html: true }); } })
    .on('#heroClip', { element(e) {
      if (!heroClip) return;
      e.setAttribute('href', 'https://www.youtube.com/watch?v=' + encodeURIComponent(heroId));
      e.setAttribute('data-type', heroType);
      e.removeAttribute('hidden');
      e.setInnerContent(heroClip, { html: true });
      if (heroSkipped) { e.setAttribute('data-hero-skipped', heroSkipped); e.before('<!-- hero skipped: ' + heroSkipped + ' -->', { html: true }); }
    } })
    .on('#clipCount', { element(e) { if (clipCount) e.setInnerContent(clipCount); } })
    .on('[data-stat="subscribers"]', { element(e) { if (stats && stats.subscribers != null) e.setInnerContent(compactNum(stats.subscribers)); } })
    .on('[data-stat="views"]', { element(e) { if (stats && stats.views != null) e.setInnerContent(compactNum(stats.views)); } })
    .on('[data-stat="videos"]', { element(e) { if (stats && stats.videos != null) e.setInnerContent(String(stats.videos)); } })
    .on('#updatedAt', { element(e) { const d = dayLabel(statsDate); if (d) e.setInnerContent(d); } })
    .on('html', { element(e) { e.setAttribute('lang',lang); e.setAttribute('dir',lang === 'ar' ? 'rtl' : 'ltr'); } })
    .on('link[rel="canonical"]', { element(e) { e.setAttribute('href',canonical); } })
    .on('meta[property="og:url"]', { element(e) { e.setAttribute('content',canonical); } })
    .on('meta[property="og:locale"]', { element(e) { e.setAttribute('content',LOCALE[lang] || 'en_US'); } })
    .on('title', { element(e) { const text = META[path] && translate('metaTitle'+META[path]); if (text) e.setInnerContent(text); } })
    .on('#languageSelect option', { element(e) { if(e.getAttribute('value')===lang)e.setAttribute('selected',''); else e.removeAttribute('selected'); } })
    .on('[data-i18n]', { element(e) { const text = translate(e.getAttribute('data-i18n-shared') || e.getAttribute('data-i18n')); if (text) e.setInnerContent(text); } })
    .on('[data-i18n-content], [data-i18n-ph], [data-i18n-label], [data-i18n-alt]', { element(e) {
      for (const [data, attr] of [['content','content'],['ph','placeholder'],['label','aria-label'],['title','title'],['alt','alt']]) {
        const text = translate(e.getAttribute('data-i18n-'+data+'-shared') || e.getAttribute('data-i18n-'+data));
        if (text) e.setAttribute(attr,htmlAttr(text));
      }
    } })
    .on('a[href]', { element(e) {
      const href = e.getAttribute('href');
      if ((lang === 'en' && requested !== 'en') || !href || href.startsWith('#')) return;
      const to = new URL(href, url);
      if (to.origin !== url.origin || !Object.hasOwn(META,pagePath(to.pathname))) return;
      to.searchParams.set('lang',lang);
      e.setAttribute('href',htmlAttr(pagePath(to.pathname)+to.search+to.hash));
    } });
  const headers = new Headers(response.headers);
  for (const name of ['etag','content-length','content-encoding','last-modified']) headers.delete(name);
  headers.set('content-language',lang);
  headers.set('vary','Accept-Language');
  headers.set('cache-control','no-cache');
  return rw.transform(new Response(response.body,{status:response.status, headers}));
};
