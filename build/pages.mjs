/* ZAYRO CLIPS - page generator.
   NOTE: the Epic notice is placed mid-page in the shipped HTML (the live pages
   are the source of truth); this template keeps the same text in both languages.
   The live site stays the base: this produces the eight pages plus the three
   legal pages from one shell that reuses the live site's header, footer and
   section markup, so the design system in styles.css / enhance.css / pages.css
   is the single source of truth.
   Run: node build/pages.mjs
*/
import { writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://zayroclips.pages.dev/";
const V = process.env.ASSET_V || new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12);

const NAV = [
  ["index.html", "navHome", "Home", "home"],
  ["/videos", "navClips", "Clips", "videos"],
  ["games.html", "navGames", "Games", "games"],
  ["blog.html", "navBlog", "Blog", "blog"],
  ["community.html", "navCommunity", "Community", "community"],
  ["socials.html", "navSocials", "Socials", "socials"],
  ["about.html", "navAbout", "About", "about"],
  ["contact.html", "navContact", "Contact", "contact"]
];

const LANGS = [["en", "EN"], ["ar", "عربي"], ["es", "ES"], ["pt", "PT"], ["de", "DE"], ["hi", "हिन्दी"], ["id", "ID"], ["ja", "日本語"], ["fr", "FR"], ["it", "IT"], ["ru", "РУС"]];

/* Platform identity (name, handle, link, icon, follow-label key) lives in
   config.js so the generated markup and the runtime cards can never disagree. */
const CFG = (() => { const win = {}; new Function("window", readFileSync(join(ROOT, "config.js"), "utf8"))(win); return win.ZAYRO_CONFIG || {}; })();
const PLATFORMS = CFG.platforms || {};
const SOCIALS = (CFG.socials || []).map((id) => Object.assign({ id }, PLATFORMS[id] || {})).filter((p) => p.url);
const icon = (id, size = 16) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false">${(PLATFORMS[id] || {}).icon || ""}</svg>`;

function head({ page, title, desc, titleKey, descKey, path }) {
  return `<!doctype html>
<html lang="en" dir="ltr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#09090d">
  <title>${title}</title>
  <meta name="description" content="${desc}" data-i18n-content="${descKey}">
  <link rel="canonical" href="${SITE}${urlPath(path)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${title}" data-i18n-content="${titleKey}">
  <meta property="og:description" content="${desc}" data-i18n-content="${descKey}">
  <meta property="og:url" content="${SITE}${urlPath(path)}">
  <meta property="og:image" content="${SITE}assets/og-cover.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${SITE}assets/og-cover.jpg">
  <link rel="icon" href="assets/2-favicon.png" type="image/png">
  <link rel="apple-touch-icon" href="assets/3-apple-touch-icon.png">
  <link rel="manifest" href="manifest.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preconnect" href="https://i.ytimg.com">
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700;800;900&family=DM+Sans:wght@400;500;600;700;800&family=Cairo:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="styles.css?v=${V}">
  <link rel="stylesheet" href="enhance.css?v=${V}">
  <link rel="stylesheet" href="pages.css?v=${V}">
</head>`;
}

function shell({ page, title, desc, titleKey, descKey, path, body }) {
  const nav = NAV.map(([href, key, label, id]) =>
    `<a href="${href}" data-i18n="${key}"${id === page ? ' aria-current="page" class="is-current"' : ""}>${label}</a>`).join("\n        ");
  const langs = LANGS.map(([c, l]) => `<option value="${c}">${l}</option>`).join("");
  return `${head({ page, title, desc, titleKey, descKey, path })}
<body data-page="${page}">
  <div id="bootScreen" aria-hidden="true"><div class="boot-mark">ZAYRO<span>CLIPS</span></div><div class="boot-bar"><i></i></div></div>
  <div class="noise" aria-hidden="true"></div>

  <header class="site-header" id="top">
    <a class="brand" href="index.html" aria-label="Zayro Clips home">
      <img class="brand-logo" src="assets/1-logo.jpg" alt="" width="48" height="48">
      <span class="brand-word">ZAYRO<span>CLIPS</span></span>
    </a>
    <button class="menu-toggle" id="menuToggle" aria-label="Toggle menu" aria-expanded="false">☰</button>
    <nav class="main-nav" id="mainNav" aria-label="Main">
        ${nav}
    </nav>
    <div class="header-actions">
      <div class="header-tools">
        <button class="icon-btn" id="themeToggle" type="button" title="Switch theme" aria-label="Switch theme" data-i18n-label="themeLabel"><svg class="ico-moon" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M20.4 14.6A8.6 8.6 0 0 1 9.4 3.6a8.6 8.6 0 1 0 11 11Z"/></svg><svg class="ico-sun" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"/></svg></button>
        <button class="icon-btn muted" id="soundToggle" type="button" title="Sound" aria-label="Sound effects" data-i18n-label="soundLabel"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M4 9.5h3L12 5.5v13L7 14.5H4Z"/><path class="sound-waves" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/><path class="sound-off" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button>
      </div>
      <label class="language-control"><span class="sr-only" data-i18n="languageLabel">Language</span>
        <select id="languageSelect" aria-label="Choose language">${langs}</select>
      </label>
      <a class="header-cta" href="https://youtube.com/@zayroclips-w5o" target="_blank" rel="noopener" data-i18n="subscribe">SUBSCRIBE ↗</a>
    </div>
  </header>

  <div class="social-strip" aria-label="Social accounts">
    <span class="strip-label" data-i18n="followEverywhere">FOLLOW EVERYWHERE</span>
${SOCIALS.map((p) => `    <a href="${p.url}" target="_blank" rel="noopener">${icon(p.id)}<span>${p.name}</span><span class="strip-handle" dir="ltr">${p.handle}</span></a>`).join("\n")}
    <a class="strip-latest" id="stripLatest" href="https://youtube.com/@zayroclips-w5o" target="_blank" rel="noopener"><i></i><b data-i18n="latestDrop">LATEST DROP</b><span id="stripLatestTitle"></span></a>
  </div>

  <main id="main">
${body}
  </main>

  <footer class="site-footer">
    <div class="wrap footer-main">
      <a class="brand" href="index.html"><img class="brand-logo" src="assets/1-logo.jpg" alt="" width="44" height="44"><span class="brand-word">ZAYRO<span>CLIPS</span></span></a>
      <p data-i18n="footerText">Gaming is better when the moment is shared.</p>
      <div class="footer-links">
        <a href="/videos" data-i18n="navClips">Clips</a>
        <a href="games.html" data-i18n="navGames">Games</a>
        <a href="blog.html" data-i18n="navBlog">Blog</a>
        <a href="community.html" data-i18n="navCommunity">Community</a>
        <a href="socials.html" data-i18n="navSocials">Socials</a>
        <a href="about.html" data-i18n="navAbout">About</a>
        <a href="contact.html" data-i18n="navContact">Contact</a>
        <a href="privacy.html" data-i18n="footerPrivacy">Privacy</a>
        <a href="terms.html" data-i18n="footerTerms">Terms</a>
        <a href="copyright.html" data-i18n="footerCopyright">Copyright</a>
      </div>
    </div>
        <aside class="game-notice"><p class="notice-epic" lang="en" dir="ltr">Portions of the materials used are trademarks and/or copyrighted works of Epic Games, Inc. All rights reserved by Epic. This material is not official and is not endorsed by Epic.</p><p class="notice-epic" lang="ar" dir="rtl">إن أجزاء من المواد المستخدمة هي علامات تجارية و/أو أعمال محمية بحقوق الطبع والنشر لشركة Epic Games, Inc. جميع الحقوق محفوظة لشركة Epic. هذه المادة ليست رسمية ولم تعتمدها شركة Epic.</p><p class="notice-mojang" lang="en" dir="ltr">NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT</p></aside>
    <div class="footer-bottom">© <span id="year"></span> ZAYRO CLIPS · <span data-i18n="footerNote">ZAYRO CLIPS is not affiliated with, sponsored by or endorsed by any game publisher.</span></div>
  </footer>

  <div class="video-modal" id="videoModal" aria-hidden="true" role="dialog" aria-modal="true"><button id="modalClose" aria-label="Close">✕</button><div id="modalFrame"></div></div>
  <div class="reader-modal" id="readerModal" aria-hidden="true" role="dialog" aria-modal="true"><button id="readerClose" aria-label="Close">✕</button><article id="readerContent"></article></div>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <div class="install-banner" id="installBanner" hidden><span data-i18n="installTitle">INSTALL ZAYRO CLIPS</span><button id="installButton" data-i18n="installButton">INSTALL APP</button><button id="installDismiss" aria-label="Dismiss">×</button></div>

  <script src="config.js?v=${V}"></script>
  <script src="lang/index.js?v=${V}"></script>
  <script src="lang-pages.en.js?v=${V}"></script>
  <script src="app.js?v=${V}" defer></script>
</body>
</html>
`;
}

/* ---------- shared section fragments ---------- */
const pageHead = (eyebrowKey, eyebrow, titleAKey, titleA, titleBKey, titleB, leadKey, lead, leadShared) => `
    <section class="page-head wrap">
      <p class="eyebrow" data-i18n="${eyebrowKey}">${eyebrow}</p>
      <h1 class="page-title"><span data-i18n="${titleAKey}">${titleA}</span> <em data-i18n="${titleBKey}">${titleB}</em></h1>
      <p class="page-lead" data-i18n="${leadKey}"${leadShared ? ` data-i18n-shared="${leadShared}"` : ""}>${lead}</p>
    </section>`;

const statsSection = (extraClass = "") => `
    <section class="numbers-section ${extraClass}" id="stats">
      <div class="wrap numbers-wrap">
        <div>
          <p class="eyebrow" data-i18n="aboutEyebrow">THE ZAYRO UNIVERSE</p>
          <h2><span data-i18n="aboutTitleA">BUILT ON</span><br><em data-i18n="aboutTitleB">BIG MOMENTS.</em></h2>
          <p data-i18n="aboutText">Every view, every comment and every new subscriber helps build the Zayro universe. Thanks for being part of it.</p>
          <a class="btn primary" href="https://youtube.com/@zayroclips-w5o" target="_blank" rel="noopener" data-i18n="joinCommunity">JOIN THE COMMUNITY ↗</a>
        </div>
        <div class="stats-grid">
          <div class="stat"><strong data-stat="subscribers">—</strong><span data-i18n="statSubs">SUBSCRIBERS</span></div>
          <div class="stat"><strong data-stat="views">—</strong><span data-i18n="statViews">TOTAL VIEWS</span></div>
          <div class="stat"><strong data-stat="videos">—</strong><span data-i18n="statVideos">PUBLISHED VIDEOS</span></div>
          <div class="stat"><strong id="updatedAt">—</strong><span data-i18n="statUpdated">LAST UPDATED</span></div>
          <p class="stats-note" id="statsStatus" data-i18n="feedNote">Channel numbers update with every new upload.</p>
        </div>
      </div>
    </section>`;

const finalCta = `
    <section class="final-cta wrap"><p class="eyebrow" data-i18n="ctaEyebrow">YOUR NEXT FAVORITE CLIP IS WAITING</p><h2><span data-i18n="ctaTitleA">THE GAME ISN'T OVER.</span><br><em data-i18n="ctaTitleB">STAY TILL THE LAST FRAME.</em></h2><a class="btn primary" href="https://youtube.com/@zayroclips-w5o" target="_blank" rel="noopener" data-i18n="ctaButton">SUBSCRIBE TO ZAYRO ↗</a></section>`;

const socialBand = `
    <section class="social-band">
      <div class="wrap social-band-inner">
        <div>
          <p class="eyebrow" data-i18n="socialsEyebrow">STAY CONNECTED</p>
          <h2><span data-i18n="socialsTitleA">FOLLOW THE</span><br><em data-i18n="socialsTitleB">CHAOS.</em></h2>
          <p class="muted-line" data-i18n="socialsLead">Every new clip, every world, every drop - in one place.</p>
        </div>
        <div class="social-links" id="socialLinks"></div>
      </div>
    </section>`;

/* ---------- pages ---------- */
const pages = [];

/* HOME - the live page, with the new hero and the eight-page navigation */
pages.push({
  file: "index.html", page: "home", path: "",
  title: "ZAYRO CLIPS — Enter the Game", desc: "Gaming highlights, GTA VI guides, Fortnite moments and AI-made scenes from ZAYRO CLIPS. Browse the clips and vote on what comes next.",
  titleKey: "metaTitleHome", descKey: "metaDescHome",
  body: `
    <section class="hero" id="featured">
      <div class="hero-bg"></div>
      <div class="hero-grid-art" aria-hidden="true"></div>
      <div class="hero-video" aria-hidden="true"><video class="hero-loop" muted loop playsinline preload="none" poster="assets/hero-loop-poster.webp" data-src="assets/hero-loop.mp4"></video></div>
      <div class="hero-content wrap">
        <p class="kicker"><i></i><span data-i18n="kicker">THE NEXT LEVEL OF GAMING MOMENTS</span></p>
        <p class="overline" data-i18n="welcome">WELCOME TO THE ZAYRO UNIVERSE</p>
        <h1><span data-i18n="heroA">PLAY LOUD.</span><em data-i18n="heroB">LIVE WILD.</em></h1>
        <p class="hero-copy" data-i18n="heroCopy">The wildest missions, funniest fails and insane clutch moments — all in one place.</p>
        <div class="hero-actions">
          <button class="btn primary" type="button" id="watchLatest" data-i18n="watchLatest">▶ WATCH LATEST CLIP</button>
          <a class="btn ghost" href="videos.html" data-i18n="explore">EXPLORE THE CLIPS ↘</a>
          <a class="btn ghost" href="https://youtube.com/@zayroclips-w5o" target="_blank" rel="noopener" data-i18n="watchChannel">▶ WATCH CHANNEL</a>
        </div>
        <div class="hero-meta">GTA VI <b>•</b> FORTNITE <b>•</b> AI VIDEO <b>•</b> MINECRAFT</div>
        <a class="hero-tiktok" href="https://www.tiktok.com/@zayro.clips1" target="_blank" rel="noopener">${icon("tiktok")}<span>TIKTOK</span></a>
        <a class="hero-art" href="https://youtube.com/@zayroclips-w5o" target="_blank" rel="noopener" aria-label="ZAYRO CLIPS on YouTube"><img class="hero-character" src="assets/zayro-character.png" alt="ZAYRO, the Zayro Clips character" width="720" height="900" onerror="this.remove()"><img class="hero-art-cover" src="assets/cover-hero.webp" srcset="assets/cover-hero-800.webp 800w, assets/cover-hero.webp 1600w" sizes="(max-width:900px) 92vw, 560px" alt="" width="1600" height="385" decoding="async"><span class="hero-art-badge">▶ YOUTUBE</span></a>
      </div>
      <div class="hero-index" data-i18n="heroIndex">01 / VICE CITY ENERGY</div>
      <a class="scroll-cue" href="#featuredClip" data-i18n="scrollCue">SCROLL TO DISCOVER ↓</a>
    </section>

    <div class="ticker"><div data-i18n="ticker">GTA VI　✦　NO REPLAY NEEDED　✦　FORTNITE　✦　PURE CHAOS　✦　GAMING HIGHLIGHTS　✦　AI SCENES　✦　GTA VI　✦　NO REPLAY NEEDED　✦　</div></div>

    <section class="section wrap" id="featuredClip">
      <div class="section-top"><span>01 / <b data-i18n="featuredEyebrow">FEATURED</b></span><i></i><small data-i18n="featuredLabel">NEWEST FROM THE CHANNEL</small></div>
      <div class="featured-panel" id="featuredCard"></div>
    </section>

    <section class="section wrap" id="clips">
      <div class="section-top"><span>02 / <b data-i18n="clipsIndex">THE ARCHIVE</b></span><i></i><small data-i18n="clipsLabel">FRESH FROM THE CHANNEL</small></div>
      <div class="section-heading"><div><p class="eyebrow" data-i18n="clipsEyebrow">RECENT UPLOADS</p><h2><span data-i18n="clipsTitleA">LATEST</span> <em data-i18n="clipsTitleB">DROPS.</em></h2></div><p data-i18n="clipsIntro">Quick hits, big reactions and moments worth watching twice. Pick your next clip.</p></div>
      <div class="clip-toolbar">
        <div class="filters" id="filterList">
          <button class="filter-chip active" data-filter="recent" data-i18n="filterRecent">RECENT</button>
          <button class="filter-chip" data-filter="GTA VI">GTA VI</button>
          <button class="filter-chip" data-filter="Fortnite">FORTNITE</button>
          <button class="filter-chip" data-filter="Other" data-i18n="filterOther">OTHER GAMES</button>
        </div>
        <input id="clipSearch" type="search" placeholder="⌕  Search clips..." aria-label="Search clips" data-i18n-ph="searchPlaceholder">
      </div>
      <p class="feed-status" id="feedStatus" role="status" data-i18n="loadingVideos">Loading channel videos…</p>
      <div class="clip-grid" id="clipGrid" aria-live="polite"></div>
      <p class="empty-state" id="emptyState" hidden data-i18n="noMatch">No clips match your search.</p>
      <div class="section-foot"><span id="clipCount">0 CLIPS</span><a class="see-more" href="videos.html" data-i18n="seeMore">SEE MORE ↗</a></div>
    </section>

    <section class="featured-band">
      <div class="wrap featured-inner">
        <div><p class="eyebrow" data-i18n="featuredEyebrow2">THE SPOTLIGHT / HAND-PICKED MOMENT</p><h2><span data-i18n="featuredTitleA">THE CITY</span><br><em data-i18n="featuredTitleB">NEVER SLEEPS.</em></h2><p data-i18n="featuredText">Step into the chaos. Catch the details. Stay for the moments that make every game unforgettable.</p><a class="text-link" href="videos.html" data-i18n="browseLatest">BROWSE LATEST CLIPS ↗</a></div>
        <div class="vice-card"><div class="sun"></div><div class="skyline"></div><span>ZAYRO<br><b data-i18n="viceB">AFTER DARK</b></span><small data-i18n="viceSmall">GAMING CULTURE / 2026</small></div>
      </div>
    </section>

    <section class="section wrap" id="blog">
      <div class="section-top"><span>03 / <b data-i18n="blogIndex">THE BLOG</b></span><i></i><small data-i18n="blogLabel">READ IT ON THE PAGE</small></div>
      <div class="section-heading"><div><p class="eyebrow" data-i18n="blogEyebrow">FROM THE BLOG</p><h2><span data-i18n="blogTitleA">GOOD READS.</span><br><em data-i18n="blogTitleB">RIGHT HERE.</em></h2></div><p data-i18n="blogIntro">Short reads from the channel. Open one and read it without leaving the page.</p></div>
      <div class="post-grid" id="postGrid"></div>
      <div class="section-foot"><span id="postCount"></span><a href="blog.html" data-i18n="allArticles">ALL ARTICLES ↗</a></div>
    </section>

    <section class="games-section" id="games">
      <div class="wrap">
        <div class="section-top"><span>04 / <b data-i18n="gamesIndex">THE PLAYGROUND</b></span><i></i><small data-i18n="gamesLabel">ONE CHANNEL / MANY WORLDS</small></div>
        <div class="section-heading"><div><p class="eyebrow" data-i18n="gamesEyebrow">CHOOSE YOUR WORLD</p><h2><span data-i18n="gamesTitleA">MORE GAMES.</span><br><em data-i18n="gamesTitleB">MORE STORIES.</em></h2></div><p data-i18n="gamesIntro">From neon-soaked streets to last-player-standing chaos. The game changes, the energy doesn't.</p></div>
        <div class="game-grid">
          <a class="game-card gta" href="games.html#gta"><small><span data-i18n="gameLabel">GAME</span> / 01</small><strong>GTA <em>VI</em></strong><span data-i18n="gameGtaSub">THE CITY IS YOURS ↗</span></a>
          <a class="game-card fortnite" href="games.html#fortnite"><small><span data-i18n="gameLabel">GAME</span> / 02</small><strong>FORTNITE</strong><span data-i18n="gameFortniteSub">DROP IN. STAND OUT. ↗</span></a>
          <a class="game-card ai" href="games.html#ai"><small><span data-i18n="gameLabel">GAME</span> / 03</small><strong>AI <em>VIDEO</em></strong><span data-i18n="gameAiSub">MADE BY MACHINE ↗</span></a>
          <a class="game-card minecraft" href="games.html#minecraft"><small><span data-i18n="gameLabel">GAME</span> / 04+</small><strong>MINECRAFT</strong><span data-i18n="playSoon">Coming soon</span></a>
        </div>
      </div>
    </section>

    <section class="section community-section" id="community">
      <div class="wrap">
        <div class="section-top"><span>05 / <b data-i18n="commIndex">THE COMMUNITY</b></span><i></i><small data-i18n="commLabel">YOUR TURN TO PLAY</small></div>
        <div class="section-heading"><div><p class="eyebrow" data-i18n="commEyebrow">ZAYRO COMMUNITY</p><h2><span data-i18n="commTitleA">MAKE YOUR</span><br><em data-i18n="commTitleB">MOVE.</em></h2></div><p data-i18n="commIntro" data-i18n-shared="commIntroShared">Choose the next game or send an idea for a future clip. Votes stay on this device for now.</p></div>
        <div class="community-grid">
          <div class="vote-panel">
            <h3 data-i18n="voteTitle">WHAT SHOULD WE PLAY NEXT?</h3>
            <div id="pollOptions" class="poll-options"></div>
            <p class="local-note" id="voteNote" role="status" data-i18n="voteNote" data-i18n-shared="voteNoteShared">One vote per device. Your vote is saved on this device only for now.</p>
          </div>
          <div class="vote-panel">
            <h3 data-i18n="weeklyTitle">WEEKLY POLL</h3>
            <p class="local-note" data-i18n="weeklyNote" data-i18n-shared="weeklyNoteShared">A new question every week. Your answer is saved on this device only for now.</p>
            <div id="weeklyOptions" class="poll-options"></div>
          </div>
        </div>
        <div class="section-foot"><span></span><a href="community.html" data-i18n="openCommunity">OPEN THE FULL COMMUNITY ↗</a></div>
      </div>
    </section>

${statsSection()}
${socialBand}
${finalCta}`
});

/* VIDEOS */
pages.push({
  file: "videos.html", page: "videos", path: "videos.html",
  title: "Clips — ZAYRO CLIPS", desc: "Every ZAYRO CLIPS video in one library: thumbnails, views, publish dates, a game tag on every clip, search, filters and an in-site player.",
  titleKey: "metaTitleVideos", descKey: "metaDescVideos",
  body: `${pageHead("clipsIndex", "THE ARCHIVE", "videosTitleA", "EVERY CLIP.", "videosTitleB", "ONE LIBRARY.", "videosLead", "Thumbnails, views, publish dates and a game tag on every clip. Press play to watch on YouTube.")}
    <section class="section wrap">
      <div class="clip-toolbar library-toolbar">
        <div class="filters" id="filterList">
          <button class="filter-chip active" data-filter="recent" data-i18n="filterRecent">RECENT</button>
          <button class="filter-chip" data-filter="GTA VI">GTA VI</button>
          <button class="filter-chip" data-filter="Fortnite">FORTNITE</button>
          <button class="filter-chip" data-filter="AI Video">AI VIDEO</button>
          <button class="filter-chip" data-filter="Minecraft">MINECRAFT</button>
          <button class="filter-chip" data-filter="Other" data-i18n="filterOther">OTHER GAMES</button>
        </div>
        <div class="library-tools">
          <input id="clipSearch" type="search" placeholder="⌕  Search clips..." aria-label="Search clips" data-i18n-ph="searchPlaceholder">
          <select id="sortSelect" aria-label="Sort clips">
            <option value="new" data-i18n="sortNew">NEWEST FIRST</option>
            <option value="views" data-i18n="sortViews">MOST VIEWED</option>
            <option value="old" data-i18n="sortOld">OLDEST FIRST</option>
          </select>
        </div>
      </div>
      <p class="feed-status" id="feedStatus" role="status" data-i18n="loadingVideos">Loading channel videos…</p>
      <div class="clip-grid" id="clipGrid" aria-live="polite"></div>
      <p class="empty-state" id="emptyState" hidden data-i18n="noMatch">No clips match your search.</p>
      <div class="section-foot"><span id="clipCount">0 CLIPS</span><a class="btn ghost yt-more" href="https://youtube.com/@zayroclips-w5o" target="_blank" rel="noopener" data-i18n="viewAllYt">VIEW ALL ON YOUTUBE ↗</a></div>
    </section>`
});

/* GAMES */
pages.push({
  file: "games.html", page: "games", path: "games.html",
  title: "GTA VI, Fortnite & AI Gaming Videos | ZAYRO CLIPS", desc: "Explore ZAYRO CLIPS gaming worlds: GTA VI, Fortnite and AI-generated scenes. Choose a category and watch the latest clips on YouTube.",
  titleKey: "metaTitleGames", descKey: "metaDescGames",
  body: `${pageHead("gamesIndex", "THE PLAYGROUND", "gamesPageTitleA", "EXPLORE GTA VI, FORTNITE &amp;", "gamesTitleB", "AI GAMING WORLDS.", "gamesPageLead", "Cairo Taxi has its own section and its own colour — and clips show up there the moment they go live.")}
    <section class="section wrap play-band" aria-labelledby="taxi-play-title">
      <div class="play-inner">
        <div class="play-copy">
          <h2 id="taxi-play-title"><span data-i18n="playTitle">Cairo Taxi</span></h2>
          <p data-i18n="playSoon">Coming soon</p>
        </div>
      </div>
    </section>
    <section class="section wrap">
      <div class="game-library">
        <a class="game-card gta" href="#gta"><small><span data-i18n="gameLabel">GAME</span> / 01</small><strong>GTA <em>VI</em></strong><span data-i18n="gameGtaSub">THE CITY IS YOURS ↗</span><b class="game-count" id="gameCount-gta"></b></a>
        <a class="game-card fortnite" href="#fortnite"><small><span data-i18n="gameLabel">GAME</span> / 02</small><strong>FORTNITE</strong><span data-i18n="gameFortniteSub">DROP IN. STAND OUT. ↗</span><b class="game-count" id="gameCount-fortnite"></b></a>
        <a class="game-card ai" href="#ai"><small><span data-i18n="gameLabel">GAME</span> / 03</small><strong>AI <em>VIDEO</em></strong><span data-i18n="gameAiSub">MADE BY MACHINE ↗</span><b class="game-count" id="gameCount-ai"></b></a>
        <a class="game-card minecraft" href="#minecraft"><small><span data-i18n="gameLabel">GAME</span> / 04</small><strong>MINECRAFT</strong><span data-i18n="playSoon">Coming soon</span><b class="game-count" id="gameCount-minecraft"></b></a>
      </div>
    </section>

    <section class="game-world gta" id="gta">
      <div class="wrap game-world-inner">
        <div class="game-world-copy"><p class="eyebrow"><span data-i18n="gameLabel">GAME</span> / 01</p><h2>GTA <em>VI</em></h2><p data-i18n="gameGtaCopy">Vice City at full volume: wanted-system guides, police chases, the details nobody notices and the fails that follow.</p><a class="text-link" href="videos.html" data-i18n="watchGame">WATCH THE CLIPS ↗</a></div>
        <div class="clip-grid game-clips" id="gameGrid-gta"></div>
      </div>
    </section>
    <section class="game-world fortnite" id="fortnite">
      <div class="wrap game-world-inner">
        <div class="game-world-copy"><p class="eyebrow"><span data-i18n="gameLabel">GAME</span> / 02</p><h2>FORTNITE</h2><p data-i18n="gameFortniteCopy">Drop in, build fast, clutch harder. Event coverage, clutch endings and the moments that decide a match in the last three seconds.</p><a class="text-link" href="videos.html" data-i18n="watchGame">WATCH THE CLIPS ↗</a></div>
        <div class="clip-grid game-clips" id="gameGrid-fortnite"></div>
        <aside class="game-notice"><p class="notice-epic" lang="en" dir="ltr">Portions of the materials used are trademarks and/or copyrighted works of Epic Games, Inc. All rights reserved by Epic. This material is not official and is not endorsed by Epic.</p><p class="notice-epic" lang="ar" dir="rtl">إن أجزاء من المواد المستخدمة هي علامات تجارية و/أو أعمال محمية بحقوق الطبع والنشر لشركة Epic Games, Inc. جميع الحقوق محفوظة لشركة Epic. هذه المادة ليست رسمية ولم تعتمدها شركة Epic.</p></aside>
      </div>
    </section>
    <section class="game-world ai" id="ai">
      <div class="wrap game-world-inner">
        <div class="game-world-copy"><p class="eyebrow"><span data-i18n="gameLabel">GAME</span> / 03</p><h2>AI <em>VIDEO</em></h2><p data-i18n="gameAiCopy">Scenes built with AI video generators, then cut and graded like a game trailer. Made by machine, edited by a human, judged by you.</p><a class="text-link" href="videos.html" data-i18n="watchGame">WATCH THE CLIPS ↗</a></div>
        <div class="clip-grid game-clips" id="gameGrid-ai"></div>
      </div>
    </section>
    <section class="game-world minecraft" id="minecraft">
      <div class="wrap game-world-inner">
        <div class="game-world-copy"><p class="eyebrow"><span data-i18n="gameLabel">GAME</span> / 04</p><h2>MINECRAFT</h2><p data-i18n="gameMinecraftCopy">Builds, redstone and the kind of plans that go wrong in the best way. The calmer world in the ZAYRO universe, until it isn't.</p><a class="text-link" href="videos.html" data-i18n="watchGame">WATCH THE CLIPS ↗</a></div>
      <aside class="game-notice game-notice--mojang"><p class="notice-mojang" lang="en" dir="ltr">NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT</p></aside>
        <div class="clip-grid game-clips" id="gameGrid-minecraft"></div>
      </div>
    </section>

    <section class="section wrap">
      <div class="callout">
        <div><h3 data-i18n="gamesCalloutTitle">WANT ANOTHER GAME ON THE CHANNEL?</h3><p data-i18n="gamesCalloutBody">Say the word on the community page. The next world is decided by votes.</p></div>
        <a class="btn primary" href="community.html" data-i18n="openCommunity">OPEN THE COMMUNITY ↗</a>
      </div>
    </section>`
});

/* BLOG */
pages.push({
  file: "blog.html", page: "blog", path: "blog.html",
  title: "Blog — ZAYRO CLIPS", desc: "Articles from ZAYRO CLIPS about GTA VI, Fortnite, chaos clips and creator craft, readable in eleven languages.",
  titleKey: "metaTitleBlog", descKey: "metaDescBlog",
  body: `${pageHead("blogIndex", "THE BLOG", "blogTitleA", "GOOD READS.", "blogTitleB", "RIGHT HERE.", "blogPageLead", "Every article opens in the page and reads in your language. No redirects, no pop-ups.")}
    <section class="section wrap">
      <div class="post-grid blog-full" id="postGrid"></div>
      <p class="feed-status" id="postStatus"></p>
    </section>`
});

/* COMMUNITY */
pages.push({
  file: "community.html", page: "community", path: "community.html",
  title: "Community — ZAYRO CLIPS", desc: "Vote on the next game, rate the clips, answer the weekly poll and send ideas. Votes stay on your device for now.",
  titleKey: "metaTitleCommunity", descKey: "metaDescCommunity",
  body: `${pageHead("commIndex", "THE COMMUNITY", "commTitleA", "MAKE YOUR", "commTitleB", "MOVE.", "communityLead", "Vote, rate and send ideas. Votes, ratings and ideas are saved on this device only for now.", "communityLeadShared")}
    <section class="section wrap">
      <div class="community-grid community-full">
        <div class="vote-panel">
          <h3 data-i18n="voteTitle">WHAT SHOULD WE PLAY NEXT?</h3>
          <p class="local-note" data-i18n="voteNote" data-i18n-shared="voteNoteShared">One vote per device. Your vote is saved on this device only for now.</p>
          <div id="pollOptions" class="poll-options"></div>
          <p class="local-note" id="voteNote" role="status"></p>
        </div>
        <div class="vote-panel">
          <h3 data-i18n="weeklyTitle">WEEKLY POLL</h3>
          <p class="local-note" data-i18n="weeklyNote" data-i18n-shared="weeklyNoteShared">A new question every week. Your answer is saved on this device only for now.</p>
          <div id="weeklyOptions" class="poll-options"></div>
          <p class="local-note" id="weeklyNote" role="status"></p>
        </div>
        <div class="vote-panel">
          <h3 data-i18n="bestTitle">VOTE FOR THE BEST CLIP</h3>
          <p class="local-note" data-i18n="bestNote" data-i18n-shared="bestNoteShared">Pick the moment that deserves the spotlight. Your pick is saved on this device only for now.</p>
          <div id="bestClipOptions" class="poll-options"></div>
          <p class="local-note" id="bestNote" role="status"></p>
        </div>
        <div class="vote-panel">
          <h3 data-i18n="rateTitle">RATE THE VIDEOS</h3>
          <p class="local-note" data-i18n="rateNote">How are the clips landing? One to five stars.</p>
          <div class="rate-row" id="rateRow" role="group" aria-label="Rate the videos"></div>
          <p class="local-note" id="rateStatus" role="status"></p>
        </div>
        <div class="vote-panel panel-wide">
          <h3 data-i18n="ideaTitle">DROP YOUR IDEA</h3>
          <p class="local-note" data-i18n="ideaNote" data-i18n-shared="ideaNoteShared">A game, a challenge or a clip idea. Saved on this device only for now.</p>
          <form id="ideaForm">
            <label><span data-i18n="ideaLabel">YOUR IDEA</span><input id="ideaInput" maxlength="180" required placeholder="A game, challenge or video idea…" data-i18n-ph="ideaPlaceholder"></label>
            <button class="btn primary" type="submit" data-i18n="ideaButton">SEND IDEA ↗</button>
            <p class="local-note" id="ideaStatus" role="status"></p>
          </form>
        </div>
        <div class="vote-panel panel-wide" id="comments">
          <h3 data-i18n="commentsTitle">COMMENTS</h3>
          <p class="local-note" data-i18n="commentsNote">Say anything about a clip, a game or the channel. No account needed.</p>
          <div class="embed-shell">
            <iframe id="commentsFrame" title="ZAYRO CLIPS comments form" src="https://docs.google.com/forms/d/e/1FAIpQLScGnVnSrehPk0uhYrN1Oq81C-9L_eFA9Yg-odg3qja_08YJ-w/viewform?embedded=true" loading="lazy" referrerpolicy="no-referrer-when-downgrade">Loading…</iframe>
          </div>
        </div>
      </div>
    </section>`
});

/* SOCIALS */
pages.push({
  file: "socials.html", page: "socials", path: "socials.html",
  title: "Socials — ZAYRO CLIPS", desc: "Every ZAYRO CLIPS account in one place: YouTube, TikTok and Instagram, with direct links and the latest uploads.",
  titleKey: "metaTitleSocials", descKey: "metaDescSocials",
  body: `${pageHead("socialsEyebrow", "STAY CONNECTED", "socialsPageTitleA", "EVERY ACCOUNT.", "socialsPageTitleB", "ONE PLACE.", "socialsPageLead", "Follow the channel where you already spend your time. Same clips, same energy.")}
    <section class="section wrap">
      <div class="account-grid">
${SOCIALS.map((p) => `        <a class="account-card ${p.id}" href="${p.url}" target="_blank" rel="noopener">
          <span class="account-icon">${icon(p.id, 26)}</span><h3>${p.name}</h3><p class="account-handle">${p.handle}</p>
          <p data-i18n="${p.descKey || "accountYoutube"}">${p.desc || ""}</p><span class="account-cta" data-i18n="${p.labelKey || "follow"}">${(p.labelKey === "subscribe" ? "SUBSCRIBE" : "FOLLOW")} ↗</span>
        </a>`).join("\n")}
      </div>
    </section>
    <section class="section wrap">
      <div class="section-heading"><div><p class="eyebrow" data-i18n="latestEyebrow">LATEST ON YOUTUBE</p><h2><span data-i18n="latestTitleA">FRESH</span> <em data-i18n="latestTitleB">DROPS.</em></h2></div><a class="text-link" href="videos.html" data-i18n="allClips">ALL CLIPS IN THE LIBRARY ↗</a></div>
      <div class="clip-grid" id="socialGrid" aria-live="polite"></div>
    </section>`
});

/* ABOUT */
pages.push({
  file: "about.html", page: "about", path: "about.html",
  title: "About — ZAYRO CLIPS", desc: "Who is behind ZAYRO CLIPS: the games, the ZAYRO character, how the clips are made and the channel numbers.",
  titleKey: "metaTitleAbout", descKey: "metaDescAbout",
  body: `${pageHead("aboutEyebrow", "THE ZAYRO UNIVERSE", "aboutPageTitleA", "BUILT ON", "aboutPageTitleB", "BIG MOMENTS.", "aboutLead", "One channel, one character, and a camera pointed at the moment everything goes right or wonderfully wrong.")}
    <section class="section wrap about-split">
      <div class="about-art"><img src="assets/zayro-character.png" alt="ZAYRO character" width="620" height="780" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'about-monogram',textContent:'Z'}))"></div>
      <div class="about-copy">
        <h2><span data-i18n="aboutStoryTitleA">MEET</span><span class="about-story-title-space"> </span><em data-i18n="aboutStoryTitleB">ZAYRO.</em></h2>
        <p data-i18n="aboutStory1">ZAYRO CLIPS is a channel about the moments games hand you for free: the chase that should have ended badly, the build that collapses, the clutch nobody saw coming.</p>
        <p data-i18n="aboutStory2">Every clip is cut for the first three seconds, captioned so it works with the sound off, and uploaded with the game named in the title so you always know what you are walking into.</p>
        <div class="about-facts">
          <div><b data-i18n="factGamesTitle">FOUR WORLDS</b><span data-i18n="factGamesBody">GTA VI, Fortnite, AI video and Minecraft</span></div>
          <div><b data-i18n="factWhereTitle">WHERE</b><span data-i18n="factWhereBody">YouTube, TikTok and Instagram</span></div>
          <div><b data-i18n="factLangTitle">ELEVEN LANGUAGES</b><span data-i18n="factLangBody">Every page, every article</span></div>
        </div>
        <a class="btn primary" href="https://youtube.com/@zayroclips-w5o" target="_blank" rel="noopener" data-i18n="joinCommunity">JOIN THE COMMUNITY ↗</a>
      </div>
    </section>
${statsSection("about-stats")}
    <section class="section wrap">
      <div class="callout"><div><h3 data-i18n="aboutCalloutTitle">GOT A MOMENT WORTH CLIPPING?</h3><p data-i18n="aboutCalloutBody">Send it in. The best ideas end up on the channel.</p></div><a class="btn primary" href="contact.html" data-i18n="navContact">CONTACT</a></div>
    </section>`
});

/* CONTACT */
pages.push({
  file: "contact.html", page: "contact", path: "contact.html",
  title: "Contact — ZAYRO CLIPS", desc: "Send a message, a clip idea or a collaboration request to ZAYRO CLIPS.",
  titleKey: "metaTitleContact", descKey: "metaDescContact",
  body: `${pageHead("contactEyebrow", "SAY HELLO", "contactTitleA", "SEND A", "contactTitleB", "MESSAGE.", "contactLead", "A clip idea, a collab, a game you want on the channel, or something that broke on this site. It all reaches the same inbox.")}
    <section class="section wrap contact-split">
      <form class="vote-panel contact-form" id="contactForm">
        <h3 data-i18n="contactFormTitle">MESSAGE THE CHANNEL</h3>
        <label><span data-i18n="yourName">YOUR NAME</span><input id="contactName" name="name" required maxlength="80" autocomplete="name"></label>
        <label><span data-i18n="yourEmail">YOUR EMAIL</span><input id="contactEmail" name="email" type="email" required maxlength="120" autocomplete="email"></label>
        <label><span data-i18n="yourMessage">YOUR MESSAGE</span><textarea id="contactMessage" name="message" rows="5" required maxlength="1200"></textarea></label>
        <button class="btn primary" type="submit" data-i18n="sendMessage">SEND MESSAGE ↗</button>
        <p class="local-note" id="contactStatus" role="status"></p>
      </form>
      <div class="contact-aside">
        <div class="vote-panel"><h3 data-i18n="contactDirectTitle">DIRECT LINKS</h3><ul class="link-list">${SOCIALS.map((p) => `<li><a href="${p.url}" target="_blank" rel="noopener">${p.name} · ${p.handle} ↗</a></li>`).join("")}</ul></div>
        <div class="vote-panel"><h3 data-i18n="contactFasterTitle">FASTER OPTIONS</h3><p class="local-note" data-i18n="contactFasterBody">For votes and ratings use the community page, and for comments on a specific clip use the comment form there.</p><a class="text-link" href="community.html" data-i18n="openCommunity">OPEN THE COMMUNITY ↗</a></div>
      </div>
    </section>`
});

/* LEGAL */
function legal(file, titleKey, title, descKey, desc, headingKey, heading, blocks) {
  return {
    file, page: "legal", path: file, title, desc, titleKey, descKey,
    body: `
    <section class="page-head wrap">
      <p class="eyebrow" data-i18n="footerLegal">LEGAL</p>
      <h1 class="page-title"><span data-i18n="${headingKey}">${heading}</span></h1>
      <p class="page-lead" data-i18n="legalUpdated">Last updated 6 December 2026</p>
    </section>
    <section class="section wrap legal-body">
      ${blocks.map(([hKey, h, pKey, p]) => `<h2 data-i18n="${hKey}">${h}</h2><p data-i18n="${pKey}">${p}</p>`).join("\n      ")}
    </section>`
  };
}

pages.push(legal("privacy.html", "metaTitlePrivacy", "Privacy — ZAYRO CLIPS", "metaDescPrivacy",
  "How ZAYRO CLIPS handles data: what is stored on your device, what is sent to the channel and what is never collected.",
  "privacyTitle", "PRIVACY", [
    ["priv1h", "What this site stores on your device", "priv1p", "Your language, theme, sound setting and your vote or rating are saved in your browser's local storage so the site remembers them. Clearing your browser data removes them."],
    ["priv2h", "What is sent to the channel", "priv2p", "When you vote, rate a clip, answer the weekly poll, send an idea or send a contact message, that answer is sent to a spreadsheet owned by ZAYRO CLIPS. Votes and ratings are stored without your name. The contact form stores the name, email and message you type."],
    ["priv3h", "Third parties", "priv3p", "The site loads fonts from Google Fonts, thumbnails and players from YouTube and uses Google Apps Script to send and retrieve comments. Those services receive your IP address and standard request data under their own privacy policies. Channel totals come from the YouTube Data API."],
    ["priv4h", "Analytics and ads", "priv4p", "This site runs no analytics, no advertising and no tracking pixels, and sets no cookies of its own."],
    ["priv5h", "Your choices", "priv5p", "You can browse the whole site without voting or sending anything. To have a vote, rating or message removed, use the contact page and say what to remove."],
    ["priv6h", "Children", "priv6p", "The site is not directed at children under 13 and no account is required to use it."]
  ]));

pages.push(legal("terms.html", "metaTitleTerms", "Terms — ZAYRO CLIPS", "metaDescTerms",
  "The terms for using the ZAYRO CLIPS site: content ownership, acceptable use and limits of liability.",
  "termsTitle", "TERMS", [
    ["term1h", "Using this site", "term1p", "You may browse, watch and share links to this site for personal, non-commercial use. Do not attempt to disrupt the site, scrape it at scale, or reuse its code or artwork as your own."],
    ["term2h", "Content", "term2p", "Clips, artwork, the ZAYRO character and the text on this site belong to ZAYRO CLIPS unless stated otherwise. Visuals in our clips are AI-generated illustrations and stylised recreations, not captured gameplay. Game names and marks belong to their owners and are used for identification and commentary only."],
    ["term3h", "Community answers", "term3p", "Votes, ratings, polls and ideas you send may be shown on the channel or used to decide what gets made next. Do not send anything unlawful, abusive, or that belongs to someone else."],
    ["term4h", "Availability", "term4p", "The site is offered as it is, with no guarantee that it stays online or that every number is exact at every moment. Channel totals come from YouTube and can lag."],
    ["term5h", "Changes", "term5p", "These terms may change as the site changes. The current version always lives on this page."]
  ]));

pages.push(legal("copyright.html", "metaTitleCopyright", "Copyright — ZAYRO CLIPS", "metaDescCopyright",
  "Copyright and trademark notice for ZAYRO CLIPS and the third-party marks it references.",
  "copyrightTitle", "COPYRIGHT", [
    ["copy1h", "Own work", "copy1p", "The ZAYRO character, the site design, the original artwork and the written articles on this site are © ZAYRO CLIPS. All rights reserved."],
    ["copy2h", "Visuals and marks", "copy2p", "GTA, Grand Theft Auto, Vice City and Rockstar Games are trademarks of Take-Two Interactive. Fortnite is a trademark of Epic Games. Minecraft is a trademark of Mojang Studios. Visuals in our clips are AI-generated illustrations and stylised recreations, not captured gameplay. Game names and marks belong to their owners and are used for identification and commentary only. ZAYRO CLIPS is not affiliated with, sponsored by or endorsed by any game publisher."],
    ["copy3h", "Music and third-party assets", "copy3p", "Any third-party music, fonts or assets used in a clip remain the property of their owners and are used under their own terms."],
    ["copy4h", "Requests", "copy4p", "If you own a right in something on this site and want it credited or removed, use the contact page with the details and it will be handled."]
  ]));

const urlPath = (f) => (f === 'index.html' ? '' : String(f).replace(/\.html$/, ''));
const robots = `User-agent: *\nAllow: /\nDisallow: /office/\nSitemap: ${SITE}sitemap.xml\n`;

/* Safety guard. The pages committed in the repo are the source of truth and
   this template can fall behind them. Nothing is written when a file on disk
   differs from what this build would produce, so a build can never replace
   newer live markup with older markup. --force overwrites anyway. */
const FORCE = process.argv.includes("--force");
const outputs = pages
  .map((p) => ({ file: p.file, next: shell(p) }))
  .concat([{ file: "robots.txt", next: robots }]);
const drifted = outputs.filter((o) => {
  try { return readFileSync(join(ROOT, o.file), "utf8") !== o.next; } catch { return false; }
});
if (drifted.length && !FORCE) {
  console.error(`Refusing to write: ${drifted.length} file(s) on disk differ from this template:`);
  for (const o of drifted) console.error(`  ${o.file}`);
  console.error("The live pages are the source of truth and this generator is behind them, so nothing was written.");
  console.error("A --force build overwrites them with older markup and drops:");
  console.error("  - the github.io -> pages.dev redirect script (kept in redirect-old-host.js)");
  console.error("  - the bot and comments scripts (bot/loader.js, comments/comments.js)");
  console.error("  - the JSON-LD block, the skip link, the playlists nav link");
  console.error("  - the hero preload, ticker band and comments section, and the second CTA button");
  console.error("  - newer meta titles and descriptions, and the current CSS version strings");
  console.error("Re-run with --force only if you really mean to replace the live pages.");
  process.exit(1);
}
for (const o of outputs) await writeFile(join(ROOT, o.file), o.next, "utf8");
console.log(`Built ${pages.length} pages: ${pages.map((p) => p.file).join(", ")}`);
