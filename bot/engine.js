/* ZAYRO CLIPS assistant — matching engine (no DOM, no network).
   Answers come from bot/kb.js, written from the site's own content. */
(function (root) {
  "use strict";
  var KBAPI = root.ZAYRO_BOT_KB || (typeof require === "function" ? require("./kb.js") : null);
  if (!KBAPI) return;
  var LANGS = KBAPI.LANGS, UI = KBAPI.UI, KB = KBAPI.KB, UNKNOWN = KBAPI.UNKNOWN,
      GUIDE = KBAPI.GUIDE, GUIDE_LINE = KBAPI.GUIDE_LINE, SITE = KBAPI.SITE;

  if (!KBAPI) return;
  var LANGS = KBAPI.LANGS, UI = KBAPI.UI, KB = KBAPI.KB, UNKNOWN = KBAPI.UNKNOWN,
      GUIDE = KBAPI.GUIDE, GUIDE_LINE = KBAPI.GUIDE_LINE, SITE = KBAPI.SITE;

  /* ---------- language ---------- */
  function detectLang() {
    var stored = null;
    try { stored = localStorage.getItem("zayro-language"); } catch (e) {}
    if (stored && LANGS.indexOf(stored) >= 0) return stored;
    var html = (document.documentElement.getAttribute("lang") || "").toLowerCase();
    if (LANGS.indexOf(html) >= 0) return html;
    var nav = (navigator.language || "en").slice(0, 2).toLowerCase();
    return LANGS.indexOf(nav) >= 0 ? nav : "en";
  }

  /* ---------- matching ---------- */
  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
      .replace(/[\u0623\u0625\u0622]/g, "\u0627")
      .replace(/\u0649/g, "\u064A")
      .replace(/\u0629/g, "\u0647")
      .replace(/[^\p{L}\p{M}\p{N}#\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  /* Latin words match whole-word, so "this" never counts as the greeting "hi".
     Arabic, Cyrillic, Devanagari and CJK carry prefixes and suffixes, so those
     match inside the word: "حقيق" finds "حقيقية". */
  function hit(n, k) {
    if (!/^[\x20-\x7E]+$/.test(k)) return n.indexOf(k) >= 0;
    var safe = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    /* Four letters or more match the start of a word, so "contact" finds
       "contactar" and "walkthrough" finds "walkthroughs". Shorter words must
       match whole, so "hi" never fires inside another word. */
    if (k.length >= 6) return n.indexOf(k) >= 0;   /* long words carry inflections: "menghubungi" holds "hubungi" */
    var tail = k.length >= 4 ? "" : "(?=$|[^\\p{L}\\p{M}\\p{N}])";
    return new RegExp("(^|[^\\p{L}\\p{M}\\p{N}])" + safe + tail, "u").test(n);
  }

  function scoreFor(text, kws) {
    var n = norm(text), total = 0, i, k, kn;
    for (i = 0; i < kws.length; i++) {
      k = kws[i];
      kn = norm(k);
      if (!kn) continue;
      if (hit(n, kn)) {
        if (!/^[\x20-\x7E]+$/.test(kn)) total += kn.length >= 3 ? 3 : 2;   /* CJK, Arabic, Cyrillic, Devanagari: two characters are a word */
        else total += kn.length >= 5 ? 3 : (kn.length >= 3 ? 2 : 1);
      }
    }
    return total;
  }

  var REAL_WORDS = /(\bai\b|real|fake|genuine|حقيقي|حقيقية|echt|\bki\b|vrai|reale|reali|vero|реальн|настоящ|ии\b|本物|実写|असली|asli|nyata)/i;
  var CLIP_WORDS = /(clip|كليب|فيديو|video|gameplay|геймплей|クリップ|動画|क्लिप|वीडियो|klip)/i;

  var GUIDE_WORDS = ["guide", "guides", "walkthrough", "دليل", "شرح", "ガイド", "गाइड", "panduan", "guia", "guía", "guías", "guida", "guide", "гайд"];

  function guideAnswer(text, lang) {
    var n = norm(text);
    var hasGuide = GUIDE_WORDS.some(function (w) { return n.indexOf(norm(w)) >= 0; });
    if (!hasGuide) return null;
    var cleaned = n.replace(/\bgta\s*(6|vi)\b/g, " ").replace(/gta6/g, " ");
    var m = cleaned.match(/(\d{1,2})/g);
    if (!m) return null;
    var num = parseInt(m[m.length - 1], 10);
    var fortnite = /fortnite|فورتنايت|フォートナイト|फोर्टनाइट|फोर्ट/.test(n);
    var map = fortnite ? GUIDE.fortnite : GUIDE.gta;
    if (!map[num]) return null;
    var game = fortnite ? "Fortnite" : "GTA 6";
    var line = (GUIDE_LINE[lang] || GUIDE_LINE.en).replace("%s", game).replace("%s", String(num)).replace("%s",
      "https://youtube.com/shorts/" + map[num]);
    return { id: "guide-" + num, text: line };
  }

  /* "When do new videos come out?" must beat the generic clips answer. */
  var SCHED_WORDS = ["upload", "schedule", "how often", "post time", "مواعيد", "امتى", "إمتى", "بينزل", "تنزل", "موعد", "wann", "wie oft", "cuándo", "cada cuánto", "quand", "quando", "ogni quanto", "когда", "как часто", "いつ", "投稿", "कब", "kapan", "berapa sering"];
  function scheduleAnswer(text, lang) {
    var n = norm(text);
    var hit = false;
    for (var i = 0; i < SCHED_WORDS.length; i++) {
      if (n.indexOf(norm(SCHED_WORDS[i])) >= 0) { hit = true; break; }
    }
    if (!hit) return null;
    var e = KB.filter(function (x) { return x.id === "schedule"; })[0];
    return e ? { id: "schedule", text: e.a[lang] || e.a.en } : null;
  }

  function answer(text, lang) {
    lang = LANGS.indexOf(lang) >= 0 ? lang : "en";
    if (!norm(text)) return { id: "empty", text: UNKNOWN[lang] };
    var g = guideAnswer(text, lang);
    if (g) return g;
    var sch = scheduleAnswer(text, lang);
    if (sch) return sch;
    /* "Is this real gameplay or AI?" is a legal question, not a video one. */
    if (REAL_WORDS.test(norm(text)) && CLIP_WORDS.test(norm(text))) {
      var legal = KB.filter(function (e) { return e.id === "legal"; })[0];
      return { id: "legal", text: legal.a[lang] || legal.a.en };
    }
    var best = null, bestScore = 0, i, s;
    for (i = 0; i < KB.length; i++) {
      s = scoreFor(text, KB[i].kw);
      if (s > bestScore) { bestScore = s; best = KB[i]; }
    }
    /* A question that names Fortnite is about Fortnite, even when it also says
       "guides" or "clips". */
    if (best && (best.id === "guides" || best.id === "videos")) {
      var fn = KB.filter(function (e) { return e.id === "fortnite"; })[0];
      if (fn && scoreFor(text, fn.kw) > 0) return { id: "fortnite", text: fn.a[lang] || fn.a.en };
    }
    if (best && bestScore >= 2) return { id: best.id, text: best.a[lang] || best.a.en };
    if (best && bestScore === 1 && best.id === "greet") return { id: best.id, text: best.a[lang] || best.a.en };
    return { id: "offtopic", text: (KB.filter(function (e) { return e.id === "offtopic"; })[0] || {}).a[lang] || UNKNOWN[lang] };
  }

  var API = { answer: answer, detectLang: detectLang, norm: norm, LANGS: LANGS, GUIDE: GUIDE };
  /* Publish the global as well as the CommonJS export. The browser widget reads
     the global, and so do the tests, which load this file as an ES module; the
     old early return left the global unset whenever `module` existed. */
  root.ZAYRO_BOT_ENGINE = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
