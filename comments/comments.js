/* Visitor comments, built on GitHub Discussions through giscus.
   Free, no API key, no ads, no server: the thread lives in the repo's Discussions.
   The iframe is only created when the section comes into view, so the page
   loads exactly as fast as before. */
(function () {
  "use strict";
  var REPO = "zayroclips/zayroclips.github.io";
  var REPO_ID = "R_kgDOWH3fww";
  var CATEGORY = "General";
  var CATEGORY_ID = "DIC_kwDOWH3fw84DNFj8";
  var LANGS = { ar: "ar", en: "en", de: "de", es: "es", fr: "fr", hi: "hi", id: "id", it: "it", ja: "ja", pt: "pt", ru: "ru" };

  function theme() {
    return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  }
  function lang() {
    var stored = null;
    try { stored = localStorage.getItem("zayro-language"); } catch (e) {}
    var code = stored || document.documentElement.getAttribute("lang") || "en";
    return LANGS[code] || "en";
  }

  function mount(section) {
    if (section.dataset.mounted) return;
    section.dataset.mounted = "1";
    var frame = document.createElement("div");
    frame.className = "comments-frame";
    var s = document.createElement("script");
    s.src = "https://giscus.app/client.js";
    s.setAttribute("data-repo", REPO);
    s.setAttribute("data-repo-id", REPO_ID);
    s.setAttribute("data-category", CATEGORY);
    s.setAttribute("data-category-id", CATEGORY_ID);
    s.setAttribute("data-mapping", "pathname");
    s.setAttribute("data-strict", "0");
    s.setAttribute("data-reactions-enabled", "1");
    s.setAttribute("data-emit-metadata", "0");
    s.setAttribute("data-input-position", "top");
    s.setAttribute("data-theme", theme());
    s.setAttribute("data-lang", lang());
    s.setAttribute("data-loading", "lazy");
    s.crossOrigin = "anonymous";
    s.async = true;
    frame.appendChild(s);
    section.appendChild(frame);
  }

  function start() {
    var sections = [].slice.call(document.querySelectorAll("[data-comments]"));
    if (!sections.length) return;
    if (!("IntersectionObserver" in window)) { sections.forEach(mount); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { mount(e.target); io.unobserve(e.target); } });
    }, { rootMargin: "300px" });
    sections.forEach(function (s) { io.observe(s); });

    /* Keep the thread in the same light/dark theme as the page. */
    var html = document.documentElement;
    new MutationObserver(function () {
      var f = document.querySelector("iframe.giscus-frame");
      if (!f) return;
      f.contentWindow.postMessage({ giscus: { setConfig: { theme: theme() } } }, "https://giscus.app");
    }).observe(html, { attributes: true, attributeFilter: ["data-theme"] });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
