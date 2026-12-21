/* ZAYRO CLIPS - one runtime for every page.
   Replaces the old script.js + enhance.js pair: same behaviour, plus the video
   library, the feed sync file, the community endpoint and the new pages.
   Every lookup is guarded, so a page that lacks a section never breaks the rest. */
(() => {
  "use strict";

  const cfg = window.ZAYRO_CONFIG || {};
  const channel = cfg.channel || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- storage that can never break the page ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* blocked storage: keep rendering */ } }
  };

  const PAGE = document.body.dataset.page || "home";
  /* Community text has an offline set (no endpoint) and a live set (endpoint
     present). The live meta description must not claim votes stay on the device. */
  const PAGE_META_SHARED = { community: "metaDescCommunityShared" };
  const PAGE_META = {
    home: ["metaTitleHome", "metaDescHome"], videos: ["metaTitleVideos", "metaDescVideos"],
    playlists: ["metaTitlePlaylists", "metaDescPlaylists"],
    games: ["metaTitleGames", "metaDescGames"], blog: ["metaTitleBlog", "metaDescBlog"],
    community: ["metaTitleCommunity", "metaDescCommunity"], socials: ["metaTitleSocials", "metaDescSocials"],
    about: ["metaTitleAbout", "metaDescAbout"], contact: ["metaTitleContact", "metaDescContact"],
    legal: [null, null],
    privacy: ["metaTitlePrivacy", "metaDescPrivacy"],
    terms: ["metaTitleTerms", "metaDescTerms"],
    copyright: ["metaTitleCopyright", "metaDescCopyright"]
  };
  const state = {
    lang: "en",
    videos: [],
    posts: [],
    filter: "recent",
    limit: PAGE === "videos" ? 200 : 4,
    query: "",
    sort: "new",
    views: {},
    stats: null,
    playlists: [],
    playlistsLive: null,
    feedSettled: false,
    feedSource: ""
  };

  /* ---------- language ---------- */
  const DICT = () => window.ZAYRO_I18N || {};
  const t = (key, fallback) => {
    const d = DICT();
    const v = (d[state.lang] && d[state.lang][key]) || (d.en && d.en[key]) || fallback || key;
    /* Right-to-left: the arrow glyphs in the copy point the other way. */
    return state.lang === "ar" ? String(v).replace(/\u2197/g, "\u2196").replace(/\u2198/g, "\u2199").replace(/\u2192/g, "\u2190") : v;
  };

  /* Page strings ship one file per language: English with the page, the rest on
     first use. Nothing here changes what a visitor sees, only how much they fetch. */
  const PAGE_STRINGS = { en: true };
  /* The language files are fetched by name, so without a version a browser or a
     service worker can keep serving the copy it cached before the last deploy.
     The page already carries the build version on its English script tag; every
     language file rides the same stamp. */
  function assetVersion() {
    const tag = document.querySelector('script[src*="lang-pages.en.js?v="]');
    const m = tag && tag.getAttribute("src").match(/\?v=([0-9a-z]+)/);
    return m ? "?v=" + m[1] : "";
  }
  function loadPageStrings(lang) {
    if (lang === "en" || PAGE_STRINGS[lang]) return Promise.resolve();
    PAGE_STRINGS[lang] = true;
    return new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = "lang-pages." + lang + ".js" + assetVersion();
      s.onload = () => resolve();
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
  }

  // An unqualified URL may be rendered in the browser language by the edge.
  // If a saved choice wins on this device, update the edge-rendered links too.
  function alignPageLinks(lang) {
    $("body").querySelectorAll("a[href]").forEach((link) => {
      const href = link.getAttribute("href");
      if (!href || href.startsWith("#") || link.hasAttribute("download")) return;
      let to;
      try { to = new URL(href, location.href); } catch { return; }
      if (to.origin !== location.origin) return;
      const page = to.pathname.replace(/^\//, "").replace(/\.html$/, "");
      if (page && page !== "index" && (page === "legal" || !Object.hasOwn(PAGE_META, page))) return;
      to.searchParams.set("lang", lang);
      link.setAttribute("href", to.pathname + to.search + to.hash);
    });
  }

  function setLanguage(next) {
    const d = DICT();
    state.lang = d[next] ? next : "en";
    store.set("zayro-language", state.lang);
    const html = document.documentElement;
    if (html.lang !== state.lang) alignPageLinks(state.lang);
    html.lang = state.lang;
    html.dir = state.lang === "ar" ? "rtl" : "ltr";
    document.body.dir = state.lang === "ar" ? "rtl" : "ltr";
    const sel = $("#languageSelect");
    if (sel) sel.value = state.lang;

    const shared = !!(cfg.community && cfg.community.endpoint);
    $$("[data-i18n]").forEach((el) => {
      const key = (shared && el.dataset.i18nShared) ? el.dataset.i18nShared : el.dataset.i18n;
      const v = t(key, el.textContent);
      if (v) el.textContent = v;
    });
    $$("[data-i18n-ph]").forEach((el) => { const v = t(el.dataset.i18nPh, ""); if (v) el.setAttribute("placeholder", v); });
    $$("[data-i18n-label]").forEach((el) => { const v = t(el.dataset.i18nLabel, ""); if (v) el.setAttribute("aria-label", v); });
    $$("[data-i18n-title]").forEach((el) => { const v = t(el.dataset.i18nTitle, ""); if (v) el.setAttribute("title", v); });
    $$("[data-i18n-alt]").forEach((el) => { const v = t(el.dataset.i18nAlt, ""); if (v) el.setAttribute("alt", v); });
    $$("[data-i18n-content]").forEach((el) => { const key = (shared && el.dataset.i18nContentShared) ? el.dataset.i18nContentShared : el.dataset.i18nContent; const v = t(key, ""); if (v) el.setAttribute("content", v); });

    /* The three legal pages share data-page="legal", so pick their meta by file name. */
    const legalPage = PAGE === "legal" ? (location.pathname.split("/").pop() || "").replace(/\.html$/, "") : "";
    const meta = PAGE_META[legalPage] || PAGE_META[PAGE];
    if (meta) {
      const title = t(meta[0], document.title);
      if (title) document.title = title;
      const desc = t((shared && PAGE_META_SHARED[PAGE]) || meta[1], "");
      const tag = $('meta[name="description"]');
      if (desc && tag) tag.setAttribute("content", desc);
    }
    renderClips();
    renderPosts();
    renderStats();
    hideDeadForms();
    renderPoll();
    renderBest();
    renderSocials();
    renderPlaylists();
    if (window.__paintComments) window.__paintComments();
    if (state.lang !== "en" && !PAGE_STRINGS[state.lang]) {
      const wanted = state.lang;
      loadPageStrings(wanted).then(() => { if (state.lang === wanted) setLanguage(wanted); });
    }
  }

  /* ---------- theme + sound ---------- */
  function initTheme() {
    if (store.get("zayro-theme", "") === "light") document.documentElement.dataset.theme = "light";
    const btn = $("#themeToggle");
    if (!btn) return;
    const paint = () => {
      const light = document.documentElement.dataset.theme === "light";
      btn.dataset.state = light ? "light" : "dark";
      btn.setAttribute("aria-pressed", String(light));
    };
    paint();
    btn.addEventListener("click", () => {
      const light = document.documentElement.dataset.theme === "light";
      if (light) delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = "light";
      store.set("zayro-theme", light ? "dark" : "light");
      paint();
      blip(light ? 440 : 660);
    });
  }

  let audioCtx = null;
  function blip(freq) {
    if (store.get("zayro-sound", "off") !== "on") return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "triangle"; o.frequency.value = freq || 520; g.gain.value = 0.045;
      o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.09);
    } catch (e) { /* audio is optional */ }
  }
  function initSound() {
    const btn = $("#soundToggle");
    if (!btn) return;
    const paint = () => {
      const on = store.get("zayro-sound", "off") === "on";
      btn.dataset.state = on ? "on" : "off";
      btn.setAttribute("aria-pressed", String(on));
      btn.classList.toggle("muted", !on);
    };
    paint();
    btn.addEventListener("click", () => {
      store.set("zayro-sound", store.get("zayro-sound", "off") === "on" ? "off" : "on");
      paint(); blip(720);
    });
    document.addEventListener("click", (e) => {
      if (e.target.closest("button, a, .clip-card, .post-card")) blip(540);
    }, true);
  }

  /* ---------- menu ---------- */
  function initMenu() {
    const btn = $("#menuToggle"), nav = $("#mainNav");
    if (!btn || !nav) return;
    const setOpen = (open) => {
      nav.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", String(open));
      /* the open menu covers the phone screen, so the page behind it must not scroll */
      document.body.classList.toggle("nav-open", open);
    };
    btn.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
    $$("#mainNav a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  }

  /* On short, narrow phones the two main actions need to precede the poster.
     Move the actual action group so keyboard and visual order agree. */
  function initCompactHero() {
    const clip = $(".hero #heroClip");
    const actions = $(".hero .hero-actions");
    if (!clip || !actions || clip.parentNode !== actions.parentNode) return;
    const compact = matchMedia("(max-width: 389px) and (max-height: 820px)");
    function arrange() {
      if (compact.matches && actions.nextElementSibling !== clip) clip.before(actions);
      else if (!compact.matches && clip.nextElementSibling !== actions) clip.after(actions);
    }
    arrange();
    compact.addEventListener("change", arrange);
  }

  /* ---------- boot screen ---------- */
  function hideBoot() {
    const el = $("#bootScreen");
    if (!el) return;
    el.classList.add("done");
    setTimeout(() => el.remove(), 700);
  }

  /* The page behind the boot screen is already painted, so a feed request that
     never answers must not keep the visitor on a black screen with the logo. */
  setTimeout(hideBoot, 3000);

  /* ---------- formatting ---------- */
  const locale = () => ({ ar: "ar-EG", hi: "hi-IN", ja: "ja-JP", ru: "ru-RU", id: "id-ID" }[state.lang] || state.lang);
  function compact(n) {
    if (n === null || n === undefined || n === "" || Number.isNaN(Number(n))) return "";
    try { return new Intl.NumberFormat(locale(), { notation: "compact", maximumFractionDigits: 1 }).format(Number(n)); }
    catch (e) { return String(n); }
  }
  function fullNum(n) {
    try { return new Intl.NumberFormat(locale()).format(Number(n)); } catch (e) { return String(n); }
  }
  function dateLabel(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    try { return new Intl.DateTimeFormat(locale(), { year: "numeric", month: "short", day: "numeric" }).format(d); }
    catch (e) { return d.toISOString().slice(0, 10); }
  }
  const thumb = (id) => (id ? "https://i.ytimg.com/vi/" + encodeURIComponent(id) + "/hqdefault.jpg" : "");
  const smallThumb = (id) => (id ? "https://i.ytimg.com/vi/" + encodeURIComponent(id) + "/mqdefault.jpg" : "");
  const bigThumb = (id) => (id ? "https://i.ytimg.com/vi/" + encodeURIComponent(id) + "/maxresdefault.jpg" : "");
  /* YouTube keeps the untouched poster of a Short at /oar2.jpg (1080x1920).
     maxresdefault is that poster padded into a 16:9 canvas, and the padding
     shows as empty strips the moment the frame is not 16:9. */
  const posterThumb = (id) => (id ? "https://i.ytimg.com/vi/" + encodeURIComponent(id) + "/oar2.jpg" : "");
  const videoIdFrom = (url) => { const m = String(url || "").match(/(?:youtu\.be\/|youtube\.com\/(?:shorts\/|watch\?v=|embed\/))([\w-]{6,})/); return m ? m[1] : ""; };
  function gameOf(v) {
    const g = String(v.game || "").toLowerCase();
    if (g.includes("gta")) return "GTA VI";
    if (g.includes("fortnite")) return "Fortnite";
    if (g.includes("minecraft")) return "Minecraft";
    if (g.includes("ai")) return "AI Video";
    const s = String(v.title || "").toLowerCase();
    if (/gta|grand theft|lucia/.test(s)) return "GTA VI";
    if (/fortnite/.test(s)) return "Fortnite";
    if (/minecraft/.test(s)) return "Minecraft";
    if (/\bai\b|generated|cinematic/.test(s)) return "AI Video";
    return "Other";
  }

  /* ---------- video data ---------- */
  function seedFromConfig() {
    const list = (cfg.videos && cfg.videos.length ? cfg.videos : cfg.videosFallback) || [];
    return list.map((v) => ({
      videoId: v.videoId || videoIdFrom(v.url),
      title: v.title || "",
      game: v.game || "",
      publishedAt: v.publishedAt || null,
      thumbnail: v.thumbnail || "",
      type: v.type || "SHORTS"
    })).filter((v) => v.videoId);
  }

  async function loadFeed() {
    if (!state.videos.length) { state.videos = seedFromConfig(); state.feedSource = "config"; }
    /* One retry: a single failed request on a phone should not drop the page
       back to the saved numbers and a stale date. */
    let res = null;
    for (let attempt = 0; attempt < 2 && !res; attempt++) {
      try {
        const r = await fetch("data/videos.json", { cache: "no-store" });
        if (r.ok) res = r;
      } catch (e) { /* retry once */ }
      if (!res && attempt === 0) await new Promise((r) => setTimeout(r, 900));
    }
    try {
      if (!res) throw new Error("feed");
      const data = await res.json();
      const list = (Array.isArray(data.videos) ? data.videos : []).filter((v) => v && v.videoId && (!v.publishedAt || new Date(v.publishedAt).getTime() <= Date.now()));
      if (list.length) {
        /* the synced feed wins for dates and new uploads; config keeps the titles we wrote */
        const byId = {};
        list.forEach((v) => { byId[v.videoId] = v; });
        const merged = state.videos.map((v) => ({ ...v, ...(byId[v.videoId] || {}), title: v.title || (byId[v.videoId] || {}).title || "" }));
        list.forEach((v) => { if (!merged.some((m) => m.videoId === v.videoId)) merged.push(v); });
        state.videos = merged;
        state.feedSource = "feed";
        state.feedUpdated = data.updatedAt || null;
        /* the hourly sync writes the channel numbers and each video's views into
           this file, so the page never calls the YouTube API itself */
        if (data.channel) {
          state.stats = {
            subscribers: data.channel.subscribers === null || data.channel.subscribers === undefined ? null : Number(data.channel.subscribers),
            views: Number(data.channel.views || 0),
            videos: Number(data.channel.videos || 0),
            asOf: dateLabel(data.statsUpdatedAt || data.updatedAt),
            live: true
          };
        }
        list.forEach((v) => { if (typeof v.views === "number") state.views[v.videoId] = v.views; });
      }
    } catch (e) { /* the config list above is already on screen */ }
    sortVideos();
    state.feedSettled = true;
    renderClips();
    renderHeroClip();
  }

  function sortVideos() {
    if (state.videos.filter((v) => v.publishedAt).length < 2) return;
    state.videos.sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0));
  }

  /* ---------- stats ---------- */
  function renderStats() {
    const saved = (cfg.channel && cfg.channel.statsFallback) || {};
    const s = state.stats || { ...saved, live: false };
    const set = (k, v) => { const el = $('[data-stat="' + k + '"]'); if (el) el.textContent = v; };
    set("subscribers", s.subscribers === null || s.subscribers === undefined ? "—" : compact(s.subscribers));
    set("views", s.views === undefined ? "—" : compact(s.views));
    set("videos", s.videos === undefined ? "—" : fullNum(s.videos));
    const up = $("#updatedAt");
    if (up) up.textContent = (s.asOf && dateLabel(s.asOf)) || s.asOf || dateLabel(new Date().toISOString());
    const note = $("#statsStatus");
    if (note) {
      note.hidden = !!s.live;
      if (!s.live) note.textContent = t("statOfflineNote", "Showing the last saved numbers.");
    }
  }

  /* The newest clip sits in the hero so a first-time visitor sees the work
     before anything asks them to subscribe. */
  function shortTitle(text, max) {
    const t = String(text).trim();
    if (t.length <= max) return t;
    const cut = t.slice(0, max);
    const space = cut.lastIndexOf(" ");
    return (space > max * 0.5 ? cut.slice(0, space) : cut).trim() + "…";
  }

  function heroPick() {
    const skip = (cfg.heroSkip || []).map(String);
    const skipped = [];
    for (const v of state.videos) {
      if (!v || !v.videoId) continue;
      if (skip.includes(String(v.videoId))) { skipped.push(v.videoId + ":hero-skip"); continue; }
      if (v.thumbOk === false) { skipped.push(v.videoId + ":" + (v.thumbNote || "thumb")); continue; }
      return { v, skipped };
    }
    return { v: null, skipped };
  }

  function renderHeroClip() {
    const host = $("#heroClip");
    if (!host) return;
    const { v, skipped } = heroPick();
    /* Leave a trail: whoever wonders in a month why the newest clip is not in
       the hero should find the reason in the markup, not guess. */
    if (skipped.length) host.setAttribute("data-hero-skipped", skipped.join(" "));
    else host.removeAttribute("data-hero-skipped");
    if (!v || !v.videoId) return;
    const kind = String(v.type || "SHORTS") === "LONG" ? "LONG" : "SHORTS";
    /* A vertical frame crops a 16:9 still and cuts the words on it, so a Short
       with no vertical poster of its own is shown in the frame its picture fits. */
    const wide = kind === "LONG" || v.posterOk === false;
    const img = host.querySelector("img");
    if (img) {
      /* The frame follows the source: a vertical poster gets the vertical file,
         a widescreen video keeps the 16:9 one. */
      img.src = wide ? bigThumb(v.videoId) : posterThumb(v.videoId);
      img.alt = v.title || "";
      /* YouTube answers a size it does not have with its 120x90 grey
         placeholder, which is a real image, so onerror never fires for it.
         The size is what tells the placeholder apart from a cover. */
      let swapped = false;
      const fallback = () => { if (swapped) return; swapped = true; img.onerror = null; img.src = bigThumb(v.videoId); };
      img.onerror = fallback;
      img.onload = () => { if (img.naturalWidth <= 120 && img.naturalHeight <= 90) fallback(); };
    }
    host.href = "https://www.youtube.com/watch?v=" + encodeURIComponent(v.videoId);
    const small = host.querySelector("small");
    const strong = host.querySelector("strong");
    host.dataset.type = wide ? "LONG" : "SHORTS";
    if (small) small.textContent = [gameOf(v), v.publishedAt ? dateLabel(v.publishedAt) : ""].filter(Boolean).join(" · ");
    /* Cut on a space: an ellipsis in the middle of a word reads as a bug. */
    if (strong) strong.textContent = shortTitle(v.title || "", 64);
    host.hidden = false;
  }

  /* ---------- clip cards ---------- */
  /* the data says SHORTS / LONG; the badge says SHORTS / VIDEO, which is what
     a viewer knows from YouTube */
  /* The type badge is a word, not a brand: it reads the same keys the edge uses
     when it writes the cards into the HTML. */
  function typeLabel(v) {
    if (v.type === "LONG") return t("typeLong", "VIDEO");
    return t("typeShorts", "SHORTS");
  }

  function clipCard(v) {
    const id = v.videoId;
    const game = gameOf(v);
    const gameLabel = game === "AI Video" ? t("pollAiVideo", game) : game;
    const views = state.views[id];
    const when = dateLabel(v.publishedAt);
    const title = v.title || t("untitledClip", "Gaming moment");
    return '<article class="clip-card">' +
      '<button class="clip-thumb" type="button" data-video="' + esc(id) + '" data-title="' + esc(title) + '" aria-label="' + esc(t("watchMoment", "Watch") + ": " + title) + '">' +
        '<img loading="lazy" width="480" height="360" src="' + esc(thumb(id)) + '" srcset="' + esc(smallThumb(id)) + ' 320w, ' + esc(thumb(id)) + ' 480w" sizes="(max-width:720px) 92vw, 360px" alt="' + esc(title) + '" onerror="this.src=\'' + esc(thumb(id)) + '\'">' +
        '<i class="play" aria-hidden="true">▶</i><small>' + esc(typeLabel(v)) + '</small>' +
      '</button>' +
      '<span class="clip-info"><small>' + esc(gameLabel) + (when ? " · " + esc(when) : "") + '</small>' +
        '<strong>' + esc(title) + '</strong>' +
        '<span class="clip-foot"><span class="clip-views">' + (views === undefined ? esc(t("watchMoment", "WATCH MOMENT")) : esc(compact(views)) + " " + esc(viewsWord(views))) + '</span>' +
        '<a href="https://www.youtube.com/watch?v=' + esc(id) + '" target="_blank" rel="noopener">YOUTUBE ↗</a></span>' +
      '</span></article>';
  }

  /* The page shows a short batch, not the whole library. Search always shows every match. */
  function filteredVideos(capped) {
    const q = state.query.trim().toLowerCase();
    let list = state.videos.slice();
    if (q) list = list.filter((v) => (v.title + " " + gameOf(v)).toLowerCase().includes(q));
    else if (state.filter !== "all" && state.filter !== "recent") {
      /* A clip can carry a raw game that the title-based guess overrides:
         cKNuy3MdQqQ is stored as Other and reads as AI Video from its title.
         The chip matches either, so no clip is invisible under its own label. */
      const want = state.filter.toLowerCase();
      list = list.filter((v) => gameOf(v) === state.filter || String(v.game || "").trim().toLowerCase() === want);
    }
    if (state.sort === "views") list = list.slice().sort((a, b) => (state.views[b.videoId] || 0) - (state.views[a.videoId] || 0));
    else if (state.sort === "old") list = list.slice().sort((a, b) => new Date(a.publishedAt || 0) - new Date(b.publishedAt || 0));
    const cap = capped !== false && !q && state.filter === "recent";
    return cap ? list.slice(0, state.limit) : list;
  }

  /* One view is a view: "1 VIEWS" is the same mistake as "1 CLIPS". Only
     English inflects this label on the site; every other language uses one
     word for both counts, so they keep their own label unchanged.
     The singular is read from the visitor's own language only: t() falls back
     to the English dictionary, so asking it for viewsLabelOne put the English
     "VIEW" on an Arabic card reading "١ VIEW". No English, no fallback. */
  function viewsWord(n) {
    /* Views follow the clip count's plural system: a language that inflects the
       noun needs one form per category, and one word for every number reads
       wrong ("1 просмотры", "2 просмотра", "11 просмотров"). Keys are
       viewsWord<Category>; a language with a single word keeps viewsLabel. */
    const d = DICT();
    const mine = d[state.lang] || {};
    let cat = "other";
    try { cat = new Intl.PluralRules(state.lang || "en").select(n); } catch (e) { /* keep the plural form */ }
    if (n === 0 && mine.viewsWordZero) cat = "zero";
    const key = "viewsWord" + cat.charAt(0).toUpperCase() + cat.slice(1);
    return mine[key]
      || (n === 1 && mine.viewsLabelOne)
      || mine.viewsWordOther
      || mine.viewsLabel
      || t("viewsLabel", "VIEWS");
  }

  /* Clip counts follow each language's plural rule, so a badge never says "1 CLIPS". */
  function clipsCount(n, pad) {
    /* Arabic counts a single clip by saying it, not by putting 1 next to the
       noun: "1 مقطع" is not how anyone writes it. */
    if (state.lang === "ar" && n === 1) return "مقطع واحد";
    /* Two is said the same way: the word alone, no digit in front of it. */
    if (state.lang === "ar" && n === 2) return "مقطعان";
    const d = DICT();
    const mine = d[state.lang] || {};
    let cat = "other";
    try { cat = new Intl.PluralRules(state.lang || "en").select(n); } catch (e) { /* keep the plural form */ }
    if (n === 0 && mine.clipsWordZero) cat = "zero";
    const key = "clipsWord" + cat.charAt(0).toUpperCase() + cat.slice(1);
    const word = mine[key] || mine.clipsWord || (d.en && d.en[key]) || (d.en && d.en.clipsWord) || "CLIPS";
    return (pad ? String(n).padStart(2, "0") : String(n)) + " " + word;
  }

  function renderClips() {
    const grid = $("#clipGrid");
    if (grid) {
      const list = filteredVideos();
      /* The pages ship with the last published library already in the HTML
         (scripts/prerender-cards.mjs). If the feed cannot be read, keep those
         cards instead of wiping the grid to an empty page. */
      const savedCards = !state.videos.length ? grid.querySelectorAll(".clip-card").length : 0;
      if (!savedCards) grid.innerHTML = list.map(clipCard).join("");
      const empty = $("#emptyState");
      if (empty) {
        empty.hidden = list.length > 0 || !state.videos.length;
        /* An empty game filter is not a failed search: name the game that has
           nothing yet instead of telling the visitor their search found nothing. */
        const gameFilter = !state.query && state.filter !== "all" && state.filter !== "recent" ? state.filter : "";
        empty.textContent = gameFilter
          ? t("noGameClips", "No {game} clips yet.").replace("{game}", gameFilter)
          : t("noMatch", "No clips match your search.");
      }
      const count = $("#clipCount");
      if (count) count.textContent = clipsCount(savedCards || list.length, true);
      const status = $("#feedStatus");
      if (status) {
        status.textContent = state.videos.length
          ? t("feedNote", "Updated with every new upload.") + (state.feedSource === "config" ? " " + t("feedConfigNote", "(saved list)") : "")
          : (state.feedSettled
            ? t("feedEmpty", "The channel feed could not be read. Open the channel on YouTube for the latest uploads.")
            : t("loadingVideos", "Loading channel videos…"));
      }
    }
    /* games page: one grid per world */
    const worlds = { gta: "GTA VI", fortnite: "Fortnite", ai: "AI Video", minecraft: "Minecraft" };
    /* Until the feed is in, every count is zero: wait for it before hiding a
       link, or the first paint flickers the links off and back on. */
    const worldsSettled = state.videos.length > 0 || state.feedSettled;
    Object.keys(worlds).forEach((key) => {
      const box = $("#gameGrid-" + key);
      const badge = $("#gameCount-" + key);
      const list = state.videos.filter((v) => gameOf(v) === worlds[key]);
      /* A world that is still coming soon shows its label, never a count of nothing. */
      const comingSoon = !!document.querySelector('.game-card[href="#' + key + '"][data-coming-soon]');
      /* The feed is not in yet: an empty list is not a count of zero. Leave the
         badge blank until the numbers are real, the same way a coming-soon world
         shows no count at all. */
      if (badge) badge.textContent = (comingSoon || !worldsSettled) ? "" : clipsCount(list.length);
      /* A world with nothing in it drops its WATCH THE CLIPS link: a button
         that opens an empty grid is worse than no button. */
      const world = document.getElementById(key);
      const watch = world ? world.querySelector(".game-world-copy .text-link") : null;
      if (watch && worldsSettled) watch.style.display = list.length ? "" : "none";
      if (box && (list.length || worldsSettled)) box.innerHTML = list.length ? list.slice(0, 3).map(clipCard).join("") : '<p class="feed-status">' + esc(t("gameNoClips", "No clips for this world yet - it is on the list.")) + '</p>';
    });
    /* socials page: newest three */
    const social = $("#socialGrid");
    if (social) social.innerHTML = state.videos.slice(0, 3).map(clipCard).join("");

    /* featured = newest */
    const featured = $("#featuredCard");
    const top = state.videos[0];
    if (featured) {
      featured.innerHTML = top
        ? '<a class="featured-shot" href="https://www.youtube.com/watch?v=' + esc(top.videoId) + '" target="_blank" rel="noopener">' +
            '<img src="' + esc(bigThumb(top.videoId)) + '" alt="' + esc(top.title) + '" onerror="this.src=\'' + esc(thumb(top.videoId)) + '\'">' +
            '<span class="featured-play">▶</span><span class="featured-tag">' + esc(gameOf(top)) + '</span></a>' +
          '<div class="featured-copy"><p class="featured-title">' + esc(top.title) + '</p>' +
            '<p class="featured-meta">' + esc(dateLabel(top.publishedAt) || t("newDrop", "NEW")) +
            (state.views[top.videoId] !== undefined ? " · " + esc(compact(state.views[top.videoId])) + " " + esc(viewsWord(state.views[top.videoId])) : "") + '</p>' +
            '<div class="featured-actions"><button class="btn primary" type="button" data-video="' + esc(top.videoId) + '" data-title="' + esc(top.title) + '">▶ ' + esc(t("watchMoment", "WATCH MOMENT")) + '</button>' +
            '<a class="btn ghost" href="https://www.youtube.com/watch?v=' + esc(top.videoId) + '" target="_blank" rel="noopener">YOUTUBE ↗</a></div></div>'
        : '<p class="feed-status">' + esc(t("featuredEmpty", "The next drop is on its way.")) + '</p>';
    }
    const strip = $("#stripLatestTitle");
    if (strip && top) { state.stripTitle = String(top.title || ""); fitStripTitle(strip, state.stripTitle); }
  }

  window.addEventListener("resize", () => {
    const el = $("#stripLatestTitle");
    if (el && state.stripTitle) fitStripTitle(el, state.stripTitle);
  });


  /* Article titles and bodies are the heaviest file on the site: the home page
     fetches them once it has painted instead of blocking the first view. */
  function loadPostStrings() {
    if (window.ZAYRO_POSTS_I18N) return Promise.resolve();
    return new Promise((res) => {
      const s = document.createElement("script");
      s.src = "data/posts-i18n.js?v=202612081640";
      s.onload = () => { window.ZAYRO_POSTS_I18N = true; renderPosts(); res(); };
      s.onerror = () => res();
      document.head.appendChild(s);
    });
  }

  /* The header strip has one line for the latest drop: show the whole title when it
     fits, otherwise drop whole words so a title never breaks mid-word. */
  function fitStripTitle(el, text) {
    el.textContent = text;
    if (!el.clientWidth || el.scrollWidth <= el.clientWidth + 1) return;
    const words = text.split(/\s+/);
    while (words.length > 1 && el.scrollWidth > el.clientWidth + 1) {
      words.pop();
      el.textContent = words.join(" ") + "…";
    }
  }

  /* ---------- blog ---------- */
  function fmtNum(n) {
    const s = String(n);
    return state.lang === "ar" ? s.replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]) : s;
  }

  /* الشيب CHAOS في config.js بيتحوّل لمفتاح ترجمة: «فوضى» في العربي.
     أي وسم تاني بيفضل زي ما هو. */
  const postTag = (p) => (p.tag === "CHAOS" ? t("catChaos", "CHAOS") : (p.tag || "ZAYRO BLOG"));

  function renderPosts() {
    const grid = $("#postGrid");
    const posts = Array.isArray(cfg.posts) ? cfg.posts : [];
    state.posts = posts;
    if (!grid) return;
    grid.innerHTML = posts.map((p, i) => {
      const title = (p.title && (p.title[state.lang] || p.title.en)) || "ZAYRO ARTICLE";
      const excerpt = (p.excerpt && (p.excerpt[state.lang] || p.excerpt.en)) || "";
      return '<button class="post-card" type="button" data-post="' + i + '"><small>' + esc(postTag(p)) + '</small><h3>' + esc(title) + '</h3><p>' + esc(excerpt) + '</p><span>' + esc(t("readArticle", "READ ARTICLE ↗")) + '</span></button>';
    }).join("");
    const count = $("#postCount");
    if (count) count.textContent = fmtNum(posts.length) + " " + t("articlesWord", "ARTICLES");
    const status = $("#postStatus");
    if (status) status.textContent = posts.length ? fmtNum(posts.length) + " " + t("articlesWord", "ARTICLES") + " · " + t("allLanguages", "READABLE IN EVERY LANGUAGE") : t("articlesEmpty", "Articles could not be loaded.");
  }

  function openPost(i) {
    const p = state.posts[i];
    if (!p) return;
    const title = (p.title && (p.title[state.lang] || p.title.en)) || "";
    const body = (p.body && (p.body[state.lang] || p.body.en)) || [];
    const box = $("#readerContent");
    if (!box) return;
    box.innerHTML = '<p class="eyebrow">' + esc(postTag(p)) + '</p><h2>' + esc(title) + '</h2>' +
      (Array.isArray(body) ? body.map((x) => '<p>' + esc(x) + '</p>').join("") : '<p>' + esc(body) + '</p>');
    const modal = $("#readerModal");
    if (modal) { modal.classList.add("open"); modal.setAttribute("aria-hidden", "false"); document.body.classList.add("locked"); }
  }
  function closePost() {
    const modal = $("#readerModal");
    if (modal) { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); document.body.classList.remove("locked"); }
  }

  /* ---------- player ---------- */
  function openVideo(id) {
    if (!id) return;
    /* Clips open on YouTube itself: no third-party iframe on this site. */
    window.open("https://www.youtube.com/watch?v=" + encodeURIComponent(id), "_blank", "noopener");
  }
  function closeVideo() {
    const modal = $("#videoModal");
    const frame = $("#modalFrame");
    if (modal) { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); }
    if (frame) frame.innerHTML = "";
    document.body.classList.remove("locked");
  }

  /* ---------- community ---------- */
  const community = cfg.community || {};
  const endpoint = community.endpoint || "";
  const connected = () => !!endpoint;

  async function post(payload) {
    if (!connected()) return { ok: false, offline: true };
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15000)
      });
      return { ok: res.ok && (await res.json()).ok === true };
    } catch (e) { return { ok: false, error: true }; }
  }

  /* Poll option labels are translated; the stored value stays the English key. */
  const POLL_LABELS = {
    "Other": "pollOther", "Other Games": "pollOther", "AI Video": "pollAiVideo",
    "GTA VI police chases": "weeklyOpt1", "Fortnite clutch endings": "weeklyOpt2",
    "AI-made cinematics": "weeklyOpt3", "Minecraft builds": "weeklyOpt4",
    "GTA VI: endings & secrets": "weeklyOpt5", "GTA VI: money routes": "weeklyOpt6",
    "Fortnite: aim drills": "weeklyOpt7", "Fortnite: late-game fights": "weeklyOpt8"
  };
  const pollLabel = (value) => (POLL_LABELS[value] ? t(POLL_LABELS[value], value) : value);
  const pollItems = (options) => options.map((o) => ({ value: o, label: pollLabel(o) }));

  const pendingVotes = new Set();
  function pollButtons(host, options, { key, type, poll, note }) {
    const picked = store.get(key, '');
    host.innerHTML = options.map((o) => {
      const value = typeof o === 'string' ? o : o.value;
      const label = typeof o === 'string' ? o : (o.label || o.value);
      const selected = picked === value;
      return '<button type="button" class="poll-option' + (selected ? ' selected' : '') + '" data-value="' + esc(value) + '" aria-pressed="' + selected + '"' + (picked || pendingVotes.has(key) ? ' disabled' : '') + '><span>' + esc(label) + '</span><span class="bar" aria-hidden="true"><i></i></span><b aria-hidden="true">' + (selected ? '✓' : '+') + '</b></button>';
    }).join('');
    host.onclick = async (e) => {
      const btn = e.target.closest('[data-value]');
      if (!btn || pendingVotes.has(key) || store.get(key, '')) return;
      const value = btn.dataset.value;
      const status = $(note);
      pendingVotes.add(key);
      host.setAttribute('aria-busy', 'true');
      $$('button', host).forEach((b) => { b.disabled = true; });
      const r = await post({ type, poll, value, lang: state.lang });
      pendingVotes.delete(key);
      host.removeAttribute('aria-busy');
      if (r.ok) {
        store.set(key, value);
        Array.from(host.children).forEach((b) => {
          const selected = b.dataset.value === value;
          b.classList.toggle('selected', selected);
          b.setAttribute('aria-pressed', String(selected));
          b.querySelector('b').textContent = selected ? '✓' : '+';
        });
        if (status) status.textContent = t('voteThanks', 'Vote counted. Thanks.');
        loadResults();
      } else {
        if (status) status.textContent = t('sendUnconfirmed', 'Could not confirm receipt. Please try again.');
        $$('button', host).forEach((b) => { b.disabled = false; });
        if (btn.isConnected) btn.focus();
      }
    };
  }

  /* The weekly poll is keyed to the ISO week. When the config still names an
     older week, the poll shows closed instead of running a stale question. */
  function isoWeekKey(d) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const start = Date.UTC(t.getUTCFullYear(), 0, 1);
    const week = Math.ceil(((t.getTime() - start) / 86400000 + 1) / 7);
    return t.getUTCFullYear() + '-w' + String(week).padStart(2, '0');
  }

  /* The votes backend is being rebuilt (20 Dec 2026). Until it is live again the
     poll blocks are hidden instead of left as buttons that always fail, so no
     visitor meets a poll that silently cannot record an answer. Set
     community.pollsLive back to true once the new deployment answers. */
  function pollsOff() {
    return !!(cfg.community && cfg.community.pollsLive === false);
  }

  function hidePolls() {
    ['pollOptions', 'weeklyOptions', 'bestClipOptions'].forEach((id) => {
      const el = document.getElementById(id);
      const panel = el && el.closest('.vote-panel');
      if (panel) panel.style.display = 'none';
    });
    const home = document.getElementById('community');
    if (home) home.style.display = 'none';
  }

  /* The contact form and the idea box post to the same dead deployment, so they
     are hidden too rather than left as a form that always answers "could not
     confirm". The contact page keeps its DIRECT LINKS panel. */
  function formsOff() {
    return !!(cfg.community && cfg.community.formsLive === false);
  }

  function hideDeadForms() {
    if (!formsOff()) return;
    ['contactForm', 'ideaForm'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const panel = el.closest('.vote-panel') || el;
      panel.style.display = 'none';
    });
  }

  function renderPoll() {
    const host = $('#pollOptions');
    if (!host) return;
    if (pollsOff()) { hidePolls(); return; }
    const options = community.pollOptions || community.poll?.options || ['GTA VI', 'Fortnite', 'AI Video', 'Other'];
    // v2 records acknowledged votes only. Legacy keys include unsuccessful submissions.
    pollButtons(host, pollItems(options), {key:'zayro-vote-confirmed', type:'vote', poll:'next-game', note:'#voteNote'});
    const weekly = $('#weeklyOptions');
    if (weekly) {
      const id = community.weeklyPollId || community.weeklyPoll?.id || 'weekly';
      const options = community.weeklyOptions || community.weeklyPoll?.options || [];
      if (id !== 'weekly' && (id !== isoWeekKey(new Date()) || !options.length)) {
        weekly.innerHTML = '<p class="local-note">' + esc(t('weeklyClosed', 'The next poll opens next week. A new question every week.')) + '</p>';
      } else {
        pollButtons(weekly, pollItems(options), {
          key:'zayro-weekly-confirmed-'+id, type:'weekly', poll:id, note:'#weeklyNote'
        });
      }
    }
    if (connected()) loadResults();
  }

  function renderBest() {
    const host = $('#bestClipOptions');
    if (!host) return;
    if (pollsOff()) { hidePolls(); return; }
    const top = state.videos.slice(0, 4);
    if (!top.length) { host.innerHTML = '<p class="feed-status">' + esc(t('loadingVideos', 'Loading channel videos…')) + '</p>'; return; }
    pollButtons(host, top.map((v) => v.title), {
      key:'zayro-best-confirmed-'+top.map(v=>v.videoId).sort().join(','), type:'best', poll:'best-clip', note:'#bestNote'
    });
  }

  async function loadResults() {
    if (!connected()) return;
    try {
      const res = await fetch(endpoint + "?action=results&poll=" + encodeURIComponent(community.weeklyPollId || community.weeklyPoll?.id || ""));
      const data = await res.json();
      const apply = (host, counts) => {
        if (!host || !counts) return;
        const sum = Object.values(counts).reduce((a, b) => a + Number(b || 0), 0);
        const total = sum || 1;
        /* An empty bar reads as a broken page and a row of zeros reads as a
           poll nobody cares about. Say it in words instead. */
        let empty = host.querySelector('.poll-empty');
        if (!sum) {
          if (!empty) { empty = document.createElement('p'); empty.className = 'poll-empty'; host.appendChild(empty); }
          empty.textContent = t('pollEmpty', 'No votes yet.');
        } else if (empty) { empty.remove(); }
        Array.from(host.children).forEach((b) => {
          if (!b.dataset || !b.dataset.value) return;
          const n = Number(counts[b.dataset.value] || 0);
          const bar = b.querySelector(".bar i");
          if (bar) bar.style.width = Math.round((n / total) * 100) + "%";
          const strong = b.querySelector("b");
          if (strong && !b.classList.contains("selected")) strong.textContent = n ? String(n) : "+";
        });
      };
      apply($("#pollOptions"), data.poll);
      apply($("#weeklyOptions"), data.weekly);
      apply($("#bestClipOptions"), data.best);
    } catch (e) { /* results are a bonus */ }
  }

  function initCommunity() {
    const rateRow = $("#rateRow");
    if (rateRow) {
      const saved = Number(store.get("zayro-rate", "0"));
      rateRow.innerHTML = [1, 2, 3, 4, 5].map((n) => '<button type="button" data-rate="' + n + '" aria-label="' + n + '/5">★</button>').join("");
      const paint = (n) => $$("button", rateRow).forEach((b, i) => b.classList.toggle("on", i < n));
      paint(saved);
      if (saved) { const s = $("#rateStatus"); if (s) s.textContent = saved + " / 5"; }
      rateRow.onclick = async (e) => {
        const b = e.target.closest("[data-rate]");
        if (!b || rateRow.getAttribute("aria-busy") === "true") return;
        rateRow.setAttribute("aria-busy", "true");
        const n = Number(b.dataset.rate);
        store.set("zayro-rate", String(n));
        paint(n);
        const s = $("#rateStatus");
        const r = await post({ type: "rate", poll: "videos", value: n, lang: state.lang, consent: true, consentAt: Date.now(), notice: t("voteConsent", "") });
        rateRow.removeAttribute("aria-busy");
        if (s) s.textContent = r.ok ? t("rateThanks", "Rating saved. Thanks.") : t("voteLocal", "Saved on this device. The shared counter is not connected yet.");
      };
    }

    const idea = $("#ideaForm");
    if (idea) {
      idea.addEventListener("submit", async (e) => {
        e.preventDefault();
        const input = $("#ideaInput"), note = $("#ideaStatus");
        const value = (input.value || "").trim();
        const send = $('button[type="submit"]', idea);
        if (!value || send.disabled) return;
        send.disabled = true;
        try {
          /* The endpoint files every answer under a poll; an idea without one comes
             back rejected and the visitor is told it could not be confirmed. */
          const r = await post({ type: 'idea', poll: 'ideas', value, lang: state.lang });
          if (note) note.textContent = r.ok ? t('ideaSent', 'Idea sent to the channel. Thanks.') : t('sendUnconfirmed', 'Could not confirm receipt. Please try again.');
          if (r.ok) { if (input.value.trim() === value) input.value = ''; blip(700); }
        } finally { send.disabled = false; }
      });
    }

    const form = $("#contactForm");
    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const note = $("#contactStatus");
        const payload = {
          type: "contact",
          name: ($("#contactName") || {}).value || "",
          email: ($("#contactEmail") || {}).value || "",
          message: ($("#contactMessage") || {}).value || "",
          lang: state.lang
        };
        payload.name = payload.name.trim(); payload.email = payload.email.trim(); payload.message = payload.message.trim();
        const send = $('button[type="submit"]', form);
        if (!payload.name || !payload.message || send.disabled) return;
        send.disabled = true;
        try {
          const r = await post(payload);
          if (note) note.textContent = r.ok ? t('messageSent', 'Message sent. Thanks.') : t('sendUnconfirmed', 'Could not confirm receipt. Please try again.');
          if (r.ok && $('#contactName').value.trim() === payload.name && $('#contactEmail').value.trim() === payload.email && $('#contactMessage').value.trim() === payload.message) form.reset();
        } finally { send.disabled = false; }
      });
    }
  }

  /* ---------- تعليقات الزوار ----------
     التعليق بيتحفظ pending ومش بيظهر غير بعد الموافقة. الزائر بياخد توكن حذف
     مرة واحدة مع رسالة التأكيد، ويقدر يسحب تعليقه بيه حتى قبل الموافقة. */
  /* ---------- طلب حذف / معرفة المحفوظ ----------
     بيتحفظ فى KV بحالة new، والرد خلال ٦ أيام عمل. */
  function initDeleteRequest() {
    const form = $("#delReqForm");
    if (!form) return;
    const note = $("#delReqStatus");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const kind = ($("#delReqKind") || {}).value || "comment";
      const text = (($("#delReqText") || {}).value || "").trim();
      const name = (($("#delReqName") || {}).value || "").trim();
      const email = (($("#delReqEmail") || {}).value || "").trim();
      const send = $("#delReqSend");
      if (text.length < 5 || (!name && !email)) { if (note) note.textContent = t("drErr", "Could not send. Try again."); return; }
      if (send) send.disabled = true;
      try {
        const r = await post({ type: "delreq", kind, text, name, email, lang: state.lang, consent: true, consentAt: Date.now() });
        if (note) note.textContent = r.ok ? t("drOk", "Sent. We answer within 6 working days.") : t("drErr", "Could not send. Try again.");
        if (r.ok) form.reset();
      } finally { if (send) send.disabled = false; }
    });
  }

  function initComments() {
    const form = $("#commentForm"), list = $("#commentList"), note = $("#commentStatus");
    if (!form) return;
    if (!cfg.community || cfg.community.commentsLive !== true) {
      const panel = $("#commentPanel"); if (panel) panel.hidden = true;
      return;
    }
    const esc2 = (v) => String(v == null ? "" : v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const paint = async () => {
      if (!list) return;
      try {
        const r = await fetch("/api?comments=community", { cache: "no-store" });
        const d = await r.json();
        const items = (d && d.comments) || [];
        list.innerHTML = items.length
          ? items.map((c) => '<article class="comment"><strong>' + esc2(c.name || "زائر") + '</strong><p>' + esc2(c.text) + '</p></article>').join("")
          : '<p class="local-note">' + esc2(t("commentEmpty", "No comments yet.")) + '</p>';
      } catch (e) { /* الشبكة وقعت — القائمة القديمة تفضل */ }
    };
    /* اللغة ممكن توصل بعد رسم القائمة — setLanguage بيعيد الرسم */
    window.__paintComments = paint;
    const box = $("#commentConsentBox"), sendBtn = $("#commentSendBtn");
    if (box && sendBtn) {
      const sync = () => { sendBtn.disabled = !box.checked; };
      box.addEventListener("change", sync); sync();
    }
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (box && !box.checked) return;
      const name = ($("#commentName") || {}).value || "";
      const text = ($("#commentText") || {}).value || "";
      if (!text.trim()) return;
      const btn = $('button[type="submit"]', form);
      if (btn) btn.disabled = true;
      try {
        const res = await fetch("/api", { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ type: "comment", name, text, page: "community", lang: state.lang,
            consent: true, consentAt: Date.now(), notice: t("commentConsent", "") }) });
        const d = await res.json();
        if (d && d.ok) {
          if (note) {
            note.innerHTML = esc2(t("commentPending", "Saved. It appears after review."));
            if (d.deleteToken && d.id) {
              const u = location.origin + "/api?delete=" + encodeURIComponent(d.deleteToken) + "&id=" + encodeURIComponent(d.id);
              note.innerHTML += ' · <a class="text-link" href="' + u + '">' + esc2(t("commentDelete", "Delete my comment")) + '</a>';
            }
          }
          form.reset(); paint();
        } else if (note) {
          note.textContent = (d && d.error === "slow") ? t("commentSlow", "One comment a minute, please.") : t("commentErr", "Could not send. Try again.");
        }
      } catch (e2) { if (note) note.textContent = t("commentErr", "Could not send. Try again."); }
      finally { if (btn) btn.disabled = false; }
    });
    paint();
  }

  /* ---------- socials ---------- */
  /* Every account card on the site renders from cfg.platforms: one map holds the
     platform's icon, name, handle, link and follow-label key, so no list can
     carry another platform's glyph or fall back to the wrong language. */
  function renderSocials() {
    const host = $("#socialLinks");
    if (!host) return;
    const plats = cfg.platforms || {};
    const order = cfg.socials || [];
    const arrow = state.lang === "ar" ? "\u2196" : "\u2197";
    host.innerHTML = order.map((id) => {
      const p = plats[id];
      if (!p) return "";
      const label = t(p.labelKey || "follow", "FOLLOW");
      /* Some dictionaries already carry the arrow; never print two. */
      const arrowed = /[\u2190-\u2199]/.test(label) ? label : label + ' ' + arrow;
      return '<a class="social-link-card" data-platform="' + esc(id) + '" href="' + esc(p.url) + '" target="_blank" rel="noopener">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">' + (p.mono || p.icon || "") + '</svg>' +
        '<b>' + esc(p.name) + '</b><small dir="ltr">' + esc(p.handle) + '</small>' +
        '<small>' + esc(arrowed) + '</small></a>';
    }).join("");
  }

  /* ---------- hero background loop (self-hosted, no third-party frame) ---------- */
  function initHeroLoop() {
    const host = document.querySelector(".hero-video");
    const video = host && host.querySelector("video");
    if (!video) return;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = navigator.connection && navigator.connection.saveData;
    /* a 270KB loop is a desktop nicety: the poster already carries the look */
    const small = window.matchMedia && window.matchMedia("(max-width: 720px)").matches;
    if (reduce || saveData || small) {
      video.remove();
      host.classList.add("poster-only");
      return;
    }
    if (video.dataset.src) video.src = video.dataset.src;
    const play = () => { const p = video.play(); if (p && p.catch) p.catch(() => {}); };
    play();
    video.addEventListener("canplay", play, { once: true });
  }

  /* ---------- filters ---------- */
  function initFilters() {
    const bar = $("#filterList");
    if (bar) {
      bar.addEventListener("click", (e) => {
        const b = e.target.closest("[data-filter]");
        if (!b) return;
        state.filter = b.dataset.filter;
        state.limit = PAGE === "videos" ? 5 : 4;
        $$(".filter-chip", bar).forEach((x) => x.classList.toggle("active", x === b));
        state.query = "";
        const search = $("#clipSearch");
        if (search) search.value = "";
        renderClips();
      });
    }
    const search = $("#clipSearch");
    if (search) search.addEventListener("input", () => { state.query = search.value; renderClips(); });
    const sort = $("#sortSelect");
    if (sort) sort.addEventListener("change", () => { state.sort = sort.value; renderClips(); });
    $$("[data-game-filter]").forEach((b) => b.addEventListener("click", () => {
      state.filter = b.dataset.gameFilter;
      $$(".filter-chip").forEach((x) => x.classList.toggle("active", x.dataset.filter === state.filter));
      renderClips();
      const target = $("#clips");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
  }

  /* ---------- global click wiring ---------- */
  function initClicks() {
    document.addEventListener("click", (e) => {
      const play = e.target.closest("[data-video]");
      if (play) { e.preventDefault(); openVideo(play.dataset.video); return; }
      const latest = e.target.closest("#watchLatest");
      if (latest) { e.preventDefault(); if (state.videos[0]) openVideo(state.videos[0].videoId); return; }
      const post = e.target.closest("[data-post]");
      if (post) { e.preventDefault(); openPost(Number(post.dataset.post)); }
    });
    const mc = $("#modalClose"); if (mc) mc.addEventListener("click", closeVideo);
    const rc = $("#readerClose"); if (rc) rc.addEventListener("click", closePost);
    const vm = $("#videoModal"); if (vm) vm.addEventListener("click", (e) => { if (e.target === vm) closeVideo(); });
    const rm = $("#readerModal"); if (rm) rm.addEventListener("click", (e) => { if (e.target === rm) closePost(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeVideo(); closePost(); } });
  }

  /* ---------- playlists ---------- */
  function playlistCard(p) {
    const url = "https://www.youtube.com/playlist?list=" + encodeURIComponent(p.id);
    const countLabel = (p.count === undefined || p.count === null) ? "" : fullNum(p.count) + " " + (p.count === 1 ? t("playlistVideoOne", "VIDEO") : t("playlistVideos", "VIDEOS"));
    return '<article class="playlist-card">' +
      '<a class="playlist-thumb" href="' + esc(url) + '" target="_blank" rel="noopener" aria-label="' + esc(p.name) + '">' +
        (p.thumb ? '<img class="playlist-backdrop" loading="lazy" src="' + esc(p.thumb) + '" alt="" aria-hidden="true">' +
          '<span class="playlist-cover"><img loading="lazy" src="' + esc(p.thumb) + '" alt=""></span>' : '') +
        (countLabel ? '<i>' + esc(countLabel) + '</i>' : '') +
      '</a>' +
      '<div class="playlist-info">' +
        '<h3>' + esc(p.name) + '</h3>' +
        '<p>' + esc(t(p.descKey, p.desc)) + '</p>' +
        '<div class="playlist-foot"><span class="pl-meta">' + esc(countLabel || t("playlistVideos", "VIDEOS")) + '</span>' +
          '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(t("playlistOpen", "OPEN ON YOUTUBE ↗")) + '</a></div>' +
      '</div></article>';
  }

  /* A playlist's itemCount also counts videos the owner has scheduled or kept
     private. The public API lists only what anyone can watch, so the count and
     the cover come from those items, never from itemCount. */
  function isPublishedVideo(v) {
    const when = Date.parse(v?.snippet?.publishedAt || '');
    return when > 0 && when <= Date.now() && v?.status?.privacyStatus === 'public';
  }

  /* Counts and covers come from data/playlists.json, written by the hourly sync;
     the config keeps a saved fallback for the first load or a missing file. */
  async function loadPlaylists() {
    if (!$('#playlistGrid')) return;
    const configured = cfg.playlists || [];
    let counts = null;
    try {
      const res = await fetch("data/playlists.json", { cache: "no-store" });
      if (res.ok) counts = (await res.json()).playlists || null;
    } catch (e) { /* the saved numbers below still render */ }
    state.playlists = configured.map((p) => {
      const live = counts && counts[p.id];
      const saved = p.fallback || {};
      const count = live ? Number(live.count || 0) : Number(saved.count || 0);
      const thumb = (live && live.thumb) || saved.thumb || "";
      return { ...p, count, thumb };
    }).filter((p) => p.count > 0);
    state.playlistsLive = !!counts;
    renderPlaylists();
  }

  function renderPlaylists() {
    const grid = $('#playlistGrid');
    if (!grid || state.playlistsLive === null) return;
    grid.innerHTML = state.playlists.map(playlistCard).join('');
    const total = $('#playlistCount');
    if (total) total.textContent = fullNum(state.playlists.length) + ' ' + t('playlistsLabel', 'PLAYLISTS');
    const status = $('#playlistStatus');
    const empty = $('#playlistEmpty');
    if (status) { status.hidden = true; status.textContent = ''; }
    if (empty) {
      empty.hidden = state.playlists.length > 0;
      empty.textContent = t('playlistsEmpty', 'Playlists could not be read right now. Open the channel on YouTube.');
    }
  }

  /* ---------- PWA ---------- */
  function initPwa() {
    let prompt = null;
    let hideTimer = null;
    const hideBanner = () => {
      const b = $("#installBanner");
      if (b) b.hidden = true;
      document.body.classList.remove("has-install-bar");
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    };
    /* The banner is an offer, not furniture: it goes away by itself and on the
       first sign of use, so it can never sit on top of a button or a link. */
    const showBanner = () => {
      const banner = $("#installBanner");
      if (!banner) return;
      banner.hidden = false;
      document.body.classList.add("has-install-bar");
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(hideBanner, 6000);
      ["scroll", "click", "touchstart", "keydown"].forEach((ev) =>
        window.addEventListener(ev, hideBanner, { once: true, passive: true }));
    };
    window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); prompt = e; showBanner(); });
    const btn = $("#installButton");
    if (btn) btn.addEventListener("click", async () => {
      if (!prompt) return;
      prompt.prompt();
      try { await prompt.userChoice; } catch (e) { /* dismissed */ }
      prompt = null;
      const banner = $("#installBanner");
      if (banner) { banner.hidden = true; document.body.classList.remove("has-install-bar"); }
    });
    const dismiss = $("#installDismiss");
    if (dismiss) dismiss.addEventListener("click", () => {
      const b = $("#installBanner");
      if (b) b.hidden = true;
      document.body.classList.remove("has-install-bar");
    });
    if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
      window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
    }
  }

  /* ---------- boot ---------- */
  async function boot() {
    initCompactHero();
    /* Shared strings arrive per language now (lang/index.js); wait for them so
       the first paint is already in the visitor's language, not English. */
    if (window.zayroCoreReady) { try { await window.zayroCoreReady; } catch (e) { /* English still applies */ } }
    const year = $("#year");
    if (year) year.textContent = new Date().getFullYear();
    initTheme(); initSound(); initMenu(); initFilters(); initClicks(); initCommunity(); initComments(); initDeleteRequest(); initPwa();
    const url = new URL(location.href);
    const requested = url.searchParams.get("lang");
    /* The server picks a language from Accept-Language when the URL has none.
       A language the visitor chose by hand is stored and must win over that. */
    const stored = store.get("zayro-language", "");
    const fallback = (stored && Object.hasOwn(DICT(), stored)) ? stored : (document.documentElement.lang || "en");
    setLanguage(Object.hasOwn(DICT(), requested) ? requested : fallback);
    /* The language files this page just fetched came before the worker existed,
       so they sit in no cache and an offline reload fell back to English. Hand
       the worker the language that won, once it is in control. */
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready.then((reg) => {
        if (reg.active) reg.active.postMessage({ type: "cache-language", lang: state.lang });
      }).catch(() => {});
    }
    const sel = $("#languageSelect");
    if (sel) sel.addEventListener("change", () => {
      // English is an explicit choice, not a return to automatic detection.
      url.searchParams.set("lang", sel.value);
      location.assign(url.href);
    });
    renderStats();
    renderHeroClip();
    try {
      /* one source for the page: the synced feed. No YouTube call from the browser. */
      await loadFeed();
      renderStats();
      renderSocials();
      renderBest();
      initHeroLoop();
    } finally {
      /* Whatever the feed did, the visitor gets the page. */
      hideBoot();
    }
    loadPlaylists();
  /* Game notices follow the page's own content: Epic's notice shows when this
     page carries a Fortnite item, Mojang's when it carries a Minecraft one.
     Matched on the card's own identity, never on body copy (a Fortnite blurb
     that mentions Minecraft must not switch the Minecraft notice on). */
  (() => {
    const nodes = document.querySelectorAll("[data-notice-game]");
    if (!nodes.length) return;
    const needs = { epic: "fortnite", minecraft: "minecraft" };
    let tries = 0;
    const apply = () => {
      const games = new Set();
      document.querySelectorAll(".game-card, .game-world").forEach((el) => {
        const cls = String(el.className || "").toLowerCase();
        if (cls.includes("fortnite")) games.add("fortnite");
        if (cls.includes("minecraft")) games.add("minecraft");
      });
      document.querySelectorAll(".clip-card, .post-card, .playlist-card").forEach((el) => {
        const t = (el.textContent || "").toLowerCase();
        if (t.includes("fortnite")) games.add("fortnite");
        if (t.includes("minecraft")) games.add("minecraft");
      });
      const none = !document.querySelector(".game-card, .game-world, .clip-card, .post-card, .playlist-card");
      nodes.forEach((n) => {
        const want = needs[n.dataset.noticeGame];
        if (!none && want && games.has(want)) n.classList.remove("off");
        else n.classList.add("off");
      });
      /* The line that frames a notice as the rights holder's own English text
         belongs to the notice: it shows only when one of them is showing. */
      const anyNotice = [...nodes].some((n) => !n.classList.contains("off"));
      document.querySelectorAll(".notice-lang").forEach((l) => l.classList.toggle("off", !anyNotice));
      if (none && ++tries < 12) setTimeout(apply, 400);
    };
    apply();
  })();
  window.ZAYRO_TEST_API = { esc, gameOf, compact, videoIdFrom };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  if (!document.querySelector('script[src^="data/posts-i18n"]') && $("#postGrid")) {
    const kick = () => setTimeout(loadPostStrings, 600);
    if (document.readyState === "complete") kick();
    else window.addEventListener("load", kick);
  }
})();
