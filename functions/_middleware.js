const SITE = 'https://zayroclips.pages.dev';
const LANGS = ['en', 'ar', 'es', 'pt', 'de', 'hi', 'id', 'ja', 'fr', 'it', 'ru'];
const META = { '/': 'Home', '/videos': 'Videos', '/playlists': 'Playlists', '/games': 'Games', '/blog': 'Blog', '/community': 'Community', '/socials': 'Socials', '/about': 'About', '/contact': 'Contact', '/privacy': 'Privacy', '/terms': 'Terms', '/copyright': 'Copyright' };
const pagePath = (p) => p === '/index.html' ? '/' : p.replace(/\.html$/, '');
const urlFor = (path, lang) => SITE + path + (lang === 'en' ? '' : '?lang=' + lang);
const rtl = (s, lang) => lang === 'ar' ? s.replace(/↗/g, '↖').replace(/↘/g, '↙').replace(/→/g, '←') : s;
const htmlAttr = (s) => s.replace(/[&"<>]/g, c => ({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'}[c]));

export const onRequest = async (context) => {
  const url = new URL(context.request.url);
  let assetPath;
  try { assetPath = decodeURIComponent(url.pathname).replace(/\\/g, '/').replace(/\/+/g, '/'); }
  catch { assetPath = '/_data/'; }
  // Also block removed paths while Pages' old-asset cache can still hold them.
  if (/^\/(?:rules(?:\.html)?|office|office-src|reports|scripts|tools|build|tests|_data|assets\/models)(?:\/|$)/i.test(assetPath)
      || /^\/(?:data\/team-reports\.json|README\.md|package\.json|test\.sh)$/i.test(assetPath)
      || /(?:^|\/)\.[^/]+/.test(assetPath)) {
    return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
  }
  const response = await context.next();
  const path = pagePath(url.pathname);
  if (!Object.hasOwn(META, path) || response.status !== 200 || !response.headers.get('content-type')?.includes('text/html')) return response;
  const requested = url.searchParams.get('lang');
  const lang = LANGS.includes(requested) ? requested : 'en';
  // No cookies or Accept-Language negotiation: each URL always has one language.
  const strings = lang === 'en' ? {} : await context.env.ASSETS.fetch(new Request(new URL('/assets/i18n-pages.json', url.origin))).then(r => {
    if (!r.ok) throw new Error('Missing language strings');
    return r.json();
  });
  if (lang !== 'en' && !strings[lang]) throw new Error('Missing requested language');
  const translate = key => key && strings[lang]?.[key] ? rtl(strings[lang][key], lang) : '';
  const canonical = urlFor(path, lang);
  const alternates = [...LANGS, 'x-default'].map(locale => '<link rel="alternate" hreflang="'+locale+'" href="'+urlFor(path, locale === 'x-default' ? 'en' : locale)+'">').join('\n');
  const rw = new HTMLRewriter()
    .on('head', { element(e) { e.append('\n'+alternates+'\n', { html:true }); } })
    .on('html', { element(e) { e.setAttribute('lang',lang); e.setAttribute('dir',lang === 'ar' ? 'rtl' : 'ltr'); } })
    .on('link[rel="canonical"]', { element(e) { e.setAttribute('href',canonical); } })
    .on('meta[property="og:url"]', { element(e) { e.setAttribute('content',canonical); } })
    .on('title', { element(e) { const text = META[path] && translate('metaTitle'+META[path]); if (text) e.setInnerContent(text); } })
    .on('#languageSelect option', { element(e) { if(e.getAttribute('value')===lang)e.setAttribute('selected',''); else e.removeAttribute('selected'); } })
    .on('[data-i18n]', { element(e) { const text = translate(e.getAttribute('data-i18n-shared') || e.getAttribute('data-i18n')); if (text) e.setInnerContent(text); } })
    .on('[data-i18n-content], [data-i18n-ph], [data-i18n-label]', { element(e) {
      for (const [data, attr] of [['content','content'],['ph','placeholder'],['label','aria-label'],['title','title']]) {
        const text = translate(e.getAttribute('data-i18n-'+data+'-shared') || e.getAttribute('data-i18n-'+data));
        if (text) e.setAttribute(attr,htmlAttr(text));
      }
    } })
    .on('a[href]', { element(e) {
      const href = e.getAttribute('href');
      if (lang === 'en' || !href || href.startsWith('#')) return;
      const to = new URL(href, url);
      if (to.origin !== url.origin || !Object.hasOwn(META,pagePath(to.pathname))) return;
      to.searchParams.set('lang',lang);
      e.setAttribute('href',htmlAttr(pagePath(to.pathname)+to.search+to.hash));
    } });
  const headers = new Headers(response.headers);
  for (const name of ['etag','content-length','content-encoding','last-modified']) headers.delete(name);
  headers.set('content-language',lang);
  headers.set('cache-control','no-cache');
  return rw.transform(new Response(response.body,{status:response.status, headers}));
};
