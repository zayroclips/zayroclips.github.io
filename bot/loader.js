/* Loads the assistant after the page is done, so it never delays the first paint. */
(function () {
  if (window.ZAYRO_BOT_LOADED) return;
  function boot() {
    if (window.ZAYRO_BOT_LOADED) return;
    window.ZAYRO_BOT_LOADED = 1;
    var css = document.createElement("link");
    css.rel = "stylesheet"; css.href = "bot/bot.css";
    document.head.appendChild(css);
    var kb = document.createElement("script");
    kb.src = "bot/kb.js";
    kb.onload = function () {
      var s = document.createElement("script");
      s.src = "bot/bot.js";
      document.body.appendChild(s);
    };
    document.body.appendChild(kb);
  }
  function idle() {
    if ("requestIdleCallback" in window) requestIdleCallback(boot, { timeout: 2500 });
    else setTimeout(boot, 1200);
  }
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });
})();
