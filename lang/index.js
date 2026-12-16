/* Shared UI strings, one file per language.
   A visitor downloads their own language plus English (the fallback), never all
   eleven. The page picks the language the same way the rest of the site does:
   ?lang= first, then the language they chose by hand, then the language the
   server negotiated from Accept-Language, then their browser. */
(function () {
  var I = (window.ZAYRO_I18N = window.ZAYRO_I18N || {});
  var LANGS = {en: 1, ar: 1, es: 1, pt: 1, de: 1, hi: 1, id: 1, ja: 1, fr: 1, it: 1, ru: 1};
  var pending = {};

  function pick() {
    var stored = "";
    try { stored = localStorage.getItem("zayro-language") || ""; } catch (e) { /* private mode */ }
    var fromUrl = "";
    try { fromUrl = new URLSearchParams(location.search).get("lang") || ""; } catch (e) { /* old browser */ }
    var candidates = [fromUrl, stored, document.documentElement.lang, (navigator.language || "en").slice(0, 2), "en"];
    for (var i = 0; i < candidates.length; i++) {
      var c = String(candidates[i] || "").toLowerCase().slice(0, 2);
      if (LANGS[c]) return c;
    }
    return "en";
  }

  window.zayroCoreLang = pick();

  window.zayroCore = function (lang) {
    var code = String(lang || "en").toLowerCase().slice(0, 2);
    if (!LANGS[code]) code = "en";
    if (I[code]) return Promise.resolve(code);
    if (pending[code]) return pending[code];
    pending[code] = new Promise(function (resolve) {
      var s = document.createElement("script");
      /* Same stamp as the page: a file fetched by name alone can come back from
         a cache that predates this deploy. */
      var tag = document.querySelector('script[src*="lang-pages.en.js?v="]');
      var m = tag && tag.getAttribute('src').match(/\?v=([0-9a-z]+)/);
      s.src = "lang/core." + code + ".js" + (m ? "?v=" + m[1] : "");
      s.async = false;
      s.onload = function () { resolve(I[code] ? code : null); };
      /* A language file that will not load is not a blank page: English already
         answered every key, so the site keeps working in English. */
      s.onerror = function () { resolve(null); };
      document.head.appendChild(s);
    });
    return pending[code];
  };

  /* English first so a missing key still has an answer, then the visitor's own. */
  window.zayroCoreReady = window.zayroCore("en").then(function () {
    return window.zayroCore(window.zayroCoreLang);
  });
})();
