/* Loads the assistant after the page is done, so it never delays the first paint. */
(function () {
  if (window.ZAYRO_BOT_LOADED) return;
  function boot() {
    if (window.ZAYRO_BOT_LOADED) return;
    window.ZAYRO_BOT_LOADED = 1;
    var css = document.createElement("link");
    css.rel = "stylesheet"; css.href = "bot/bot.css?v=202612160933";
    document.head.appendChild(css);
    var chain = ["bot/kb.js?v=20261211a", "bot/engine.js?v=20261211a", "bot/bot.js?v=20261215a"];
    (function next() {
      var src = chain.shift();
      if (!src) return;
      var s = document.createElement("script");
      s.src = src;
      s.onload = next;
      document.body.appendChild(s);
    })();
  }
  function idle() {
    if ("requestIdleCallback" in window) requestIdleCallback(boot, { timeout: 2500 });
    else setTimeout(boot, 1200);
  }
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });
})();
