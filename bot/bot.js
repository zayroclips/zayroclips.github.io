/* ZAYRO CLIPS assistant — widget.
   Runs entirely in the visitor's browser: no request, no key, no cost. */
(function () {
  "use strict";
  var ENG = window.ZAYRO_BOT_ENGINE;
  if (!ENG) return;
  var KBAPI = window.ZAYRO_BOT_KB;
  var LANGS = ENG.LANGS, UI = KBAPI.UI, KB = KBAPI.KB, answer = ENG.answer, detectLang = ENG.detectLang;

  /* ---------- widget ---------- */
  var LIMIT_MAX = 30, LIMIT_WINDOW = 3600 * 1000;
  var state = { lang: detectLang(), open: false, busy: false };

  function limitHit() {
    var now = Date.now(), log = [];
    try { log = JSON.parse(localStorage.getItem("zayro-bot-log") || "[]") || []; } catch (e) { log = []; }
    log = log.filter(function (t) { return now - t < LIMIT_WINDOW; });
    if (log.length >= LIMIT_MAX) { try { localStorage.setItem("zayro-bot-log", JSON.stringify(log)); } catch (e) {} return true; }
    log.push(now);
    try { localStorage.setItem("zayro-bot-log", JSON.stringify(log)); } catch (e) {}
    return false;
  }

  function el(tag, cls, attrs) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (attrs) for (var k in attrs) if (attrs.hasOwnProperty(k)) n.setAttribute(k, attrs[k]);
    return n;
  }

  function linkify(node, text) {
    var parts = String(text).split(/(https?:\/\/[^\s]+)/g);
    parts.forEach(function (p) {
      if (/^https?:\/\//.test(p)) {
        var a = el("a", null, { href: p, target: "_blank", rel: "noopener noreferrer" });
        a.textContent = p.replace(/^https?:\/\//, "").replace(/\/$/, "");
        node.appendChild(a);
      } else if (p) {
        node.appendChild(document.createTextNode(p));
      }
    });
  }

  var root, panel, list, input, sendBtn, chipsRow, titleEl, subEl, btn;

  function applyLang() {
    var t = UI[state.lang] || UI.en;
    root.setAttribute("dir", state.lang === "ar" ? "rtl" : "ltr");
    titleEl.textContent = t.title;
    subEl.textContent = t.sub;
    input.setAttribute("placeholder", t.ph);
    input.setAttribute("aria-label", t.ph);
    sendBtn.setAttribute("aria-label", t.send);
    sendBtn.textContent = t.send;
    btn.setAttribute("aria-label", t.title);
    chipsRow.innerHTML = "";
    t.chips.forEach(function (c) {
      var b = el("button", "zb-chip", { type: "button" });
      b.textContent = c;
      b.addEventListener("click", function () { ask(c); });
      chipsRow.appendChild(b);
    });
  }

  function bubble(text, who) {
    var row = el("div", "zb-row zb-" + who);
    var b = el("div", "zb-bubble");
    linkify(b, text);
    row.appendChild(b);
    list.appendChild(row);
    list.scrollTop = list.scrollHeight;
  }

  function ask(text) {
    text = String(text || "").trim();
    if (!text) return;
    if (limitHit()) { bubble((UI[state.lang] || UI.en).limit, "bot"); return; }
    bubble(text, "me");
    input.value = "";
    var res = answer(text, state.lang);
    setTimeout(function () { bubble(res.text, "bot"); }, 180);
  }

  function setOpen(next) {
    state.open = next;
    panel.classList.toggle("is-open", next);
    panel.setAttribute("aria-hidden", next ? "false" : "true");
    btn.setAttribute("aria-expanded", next ? "true" : "false");
    if (next) {
      if (!list.childNodes.length) bubble((UI[state.lang] || UI.en).chips.length ? intro() : "", "bot");
      setTimeout(function () { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }, 120);
    } else {
      btn.focus({ preventScroll: true });
    }
  }

  function intro() {
    var t = UI[state.lang] || UI.en;
    var a = KB.filter(function (e) { return e.id === "about"; })[0];
    return a.a[state.lang] || a.a.en;
  }

  function build() {
    root = el("div", "zb-root");
    btn = el("button", "zb-btn", { type: "button", "aria-expanded": "false", "aria-controls": "zbPanel" });
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 3c5 0 9 3.4 9 7.6 0 4.2-4 7.6-9 7.6-.9 0-1.8-.1-2.6-.3L5 20.5l.7-3.2C3.4 15.8 3 13.4 3 10.6 3 6.4 7 3 12 3Zm-4 8.9a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Zm4 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Zm4 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Z"/></svg>';

    panel = el("section", "zb-panel", { id: "zbPanel", role: "dialog", "aria-modal": "false", "aria-hidden": "true" });
    var head = el("header", "zb-head");
    var headText = el("div", "zb-head-text");
    titleEl = el("strong", "zb-title");
    subEl = el("span", "zb-sub");
    headText.appendChild(titleEl); headText.appendChild(subEl);
    var close = el("button", "zb-close", { type: "button" });
    close.innerHTML = "&times;";
    close.addEventListener("click", function () { setOpen(false); });
    head.appendChild(headText); head.appendChild(close);

    list = el("div", "zb-list", { role: "log", "aria-live": "polite", "aria-relevant": "additions" });
    chipsRow = el("div", "zb-chips");

    var form = el("form", "zb-form");
    input = el("input", "zb-input", { type: "text", maxlength: "300", autocomplete: "off" });
    sendBtn = el("button", "zb-send", { type: "submit" });
    form.appendChild(input); form.appendChild(sendBtn);
    form.addEventListener("submit", function (e) { e.preventDefault(); ask(input.value); });

    panel.appendChild(head); panel.appendChild(list); panel.appendChild(chipsRow); panel.appendChild(form);
    root.appendChild(panel); root.appendChild(btn);
    document.body.appendChild(root);

    btn.addEventListener("click", function () { setOpen(!state.open); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && state.open) setOpen(false); });
    var sel = document.getElementById("languageSelect");
    if (sel) sel.addEventListener("change", function () {
      state.lang = LANGS.indexOf(sel.value) >= 0 ? sel.value : "en";
      applyLang();
    });
    applyLang();
    bubble(intro(), "bot");
  }

  function safeBuild() {
    try { build(); } catch (e) {
      /* A broken assistant must never take the page with it. */
      var stray = document.querySelector(".zb-root");
      if (stray && stray.parentNode) stray.parentNode.removeChild(stray);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", safeBuild);
  else safeBuild();
})();

/* The launcher is fixed to the bottom-right corner. On a phone that corner is
   exactly where SUBSCRIBE ON YOUTUBE sits, so the bubble swallows the tap on
   the site's main money button. Nudge the bubble up until it is clear of any
   hero button it would cover, and put it back when they scroll away. The
   buttons themselves never move. */
(function () {
  var root = null, btn = null, frame = 0;
  function lift() {
    frame = 0;
    if (!btn) return;
    root.style.transform = "";
    var acts = document.querySelector(".hero-actions");
    if (!acts) return;
    var a = acts.getBoundingClientRect();
    var b = btn.getBoundingClientRect();
    if (b.bottom <= a.top || b.top >= a.bottom || b.right <= a.left || b.left >= a.right) return;
    var shift = Math.round(b.bottom - a.top + 10);
    if (shift > 0) root.style.transform = "translateY(-" + shift + "px)";
  }
  function queue() { if (!frame) frame = requestAnimationFrame(lift); }
  function attach() {
    root = document.querySelector(".zb-root");
    btn = root && root.querySelector(".zb-btn");
    if (!btn) return false;
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    queue();
    setTimeout(queue, 400);
    setTimeout(queue, 1200);
    return true;
  }
  function wait() {
    if (attach()) return;
    var tries = 0;
    var t = setInterval(function () { if (attach() || ++tries > 40) clearInterval(t); }, 250);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wait);
  else wait();
})();
