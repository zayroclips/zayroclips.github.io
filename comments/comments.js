/* Visitor comments — no account needed.
   Writes go to a Google Apps Script web app that appends a row to the
   channel owner's sheet with status "pending"; the owner approves a row by
   setting its status to "approved", and only approved rows are shown here.
   Free, no API key, no server. The form and the list are only built when the
   section scrolls into view, so pages load exactly as fast as before. */
(function () {
  "use strict";

  /* Filled in at deploy time. While empty the block stays hidden. */
  var ENDPOINT = "https://script.google.com/macros/s/AKfycbzp1XN-nQyzU88OcvBdAcEjvt5iBimGCc5AGEnagB6n6ZG06cDAK-itvEWAqPoUqF1oBA/exec";
  var MAX_TEXT = 800;
  var MAX_PER_HOUR = 3;

  function langCode() {
    var s = null;
    try { s = localStorage.getItem("zayro-language"); } catch (e) {}
    return s || document.documentElement.getAttribute("lang") || "en";
  }
  function t(key, fallback) {
    var dict = (window.ZAYRO_I18N || {})[langCode()] || {};
    return dict[key] || fallback;
  }
  function visitorId() {
    try {
      var v = localStorage.getItem("zayro-comment-visitor");
      if (!v) {
        v = "v" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        localStorage.setItem("zayro-comment-visitor", v);
      }
      return v;
    } catch (e) { return "anon"; }
  }
  function recentPosts() {
    try {
      var raw = JSON.parse(localStorage.getItem("zayro-comment-times") || "[]");
      var cut = Date.now() - 3600000;
      return raw.filter(function (n) { return n > cut; });
    } catch (e) { return []; }
  }
  function rememberPost() {
    try {
      var now = recentPosts();
      now.push(Date.now());
      localStorage.setItem("zayro-comment-times", JSON.stringify(now.slice(-10)));
    } catch (e) {}
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function renderList(box, items) {
    box.innerHTML = "";
    if (!items || !items.length) {
      box.appendChild(el("p", "comments-empty", t("cEmpty", "No comments yet.")));
      return;
    }
    items.forEach(function (it) {
      var card = el("div", "comment-card");
      var head = el("div", "comment-meta");
      head.appendChild(el("span", "comment-name", it.name || "—"));
      if (it.date) head.appendChild(el("span", "comment-date", it.date));
      var body = el("p", "comment-text", it.text || "");
      body.setAttribute("dir", "auto");
      card.appendChild(head);
      card.appendChild(body);
      box.appendChild(card);
    });
  }

  function loadList(box) {
    if (!ENDPOINT) return;
    window.zayroCommentsList = function (data) {
      renderList(box, (data && data.items) || []);
    };
    var s = document.createElement("script");
    s.src = ENDPOINT + "?mode=list&callback=zayroCommentsList&t=" + Date.now();
    s.async = true;
    s.onerror = function () { renderList(box, []); };
    document.body.appendChild(s);
  }

  function fallbackPost(data, done) {
    /* Plain form post into a hidden frame: works even if fetch is blocked. */
    var frameName = "zayro-post-" + Date.now();
    var frame = document.createElement("iframe");
    frame.name = frameName;
    frame.style.display = "none";
    document.body.appendChild(frame);
    var form = document.createElement("form");
    form.method = "POST";
    form.action = ENDPOINT;
    form.target = frameName;
    form.style.display = "none";
    Object.keys(data).forEach(function (k) {
      var input = document.createElement("input");
      input.type = "hidden";
      input.name = k;
      input.value = data[k];
      form.appendChild(input);
    });
    document.body.appendChild(form);
    form.submit();
    setTimeout(function () { done(true); }, 1200);
  }

  function buildForm(section) {
    var page = section.getAttribute("data-comments") || "site";
    var form = el("form", "comments-form");
    form.setAttribute("novalidate", "novalidate");

    var nameId = "c-name-" + page, textId = "c-text-" + page;

    var nameWrap = el("label", "comments-field");
    nameWrap.setAttribute("for", nameId);
    nameWrap.appendChild(el("span", "comments-label", t("cName", "Your name")));
    var nameInput = el("input", "comments-input");
    nameInput.id = nameId;
    nameInput.type = "text";
    nameInput.maxLength = 40;
    nameInput.autocomplete = "nickname";
    nameInput.placeholder = t("cNamePh", "Name or nickname");
    nameWrap.appendChild(nameInput);

    var textWrap = el("label", "comments-field comments-field-wide");
    textWrap.setAttribute("for", textId);
    textWrap.appendChild(el("span", "comments-label", t("cText", "Your comment")));
    var textArea = el("textarea", "comments-input comments-textarea");
    textArea.id = textId;
    textArea.maxLength = MAX_TEXT;
    textArea.rows = 3;
    textArea.placeholder = t("cTextPh", "Write your comment…");
    textArea.setAttribute("dir", "auto");
    textWrap.appendChild(textArea);

    /* Honeypot: real people never see or fill this. */
    var honey = el("input", "comments-honey");
    honey.type = "text";
    honey.name = "website";
    honey.tabIndex = -1;
    honey.autocomplete = "off";
    honey.setAttribute("aria-hidden", "true");

    var footer = el("div", "comments-actions");
    var counter = el("span", "comments-counter", "0/" + MAX_TEXT);
    var send = el("button", "comments-send");
    send.type = "submit";
    send.textContent = t("cSend", "Send comment ↗");
    footer.appendChild(counter);
    footer.appendChild(send);

    var status = el("p", "comments-status");
    status.setAttribute("role", "status");

    form.appendChild(nameWrap);
    form.appendChild(textWrap);
    form.appendChild(honey);
    form.appendChild(footer);
    form.appendChild(status);
    section.appendChild(form);

    var openedAt = Date.now();
    textArea.addEventListener("input", function () {
      counter.textContent = textArea.value.length + "/" + MAX_TEXT;
    });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var text = textArea.value.trim();
      if (text.length < 2) {
        status.className = "comments-status is-error";
        status.textContent = t("cError", "That didn't send. Try again.");
        textArea.focus();
        return;
      }
      if (recentPosts().length >= MAX_PER_HOUR) {
        status.className = "comments-status is-error";
        status.textContent = t("cRate", "Too many messages — wait a bit and try again.");
        return;
      }
      send.disabled = true;
      status.className = "comments-status";
      status.textContent = t("cSending", "Sending…");

      var data = {
        name: nameInput.value.trim(),
        comment: text,
        lang: langCode(),
        page: page,
        vid: visitorId(),
        honey: honey.value,
        elapsed: String(Date.now() - openedAt)
      };

      function done(ok) {
        send.disabled = false;
        if (ok) {
          rememberPost();
          form.reset();
          counter.textContent = "0/" + MAX_TEXT;
          status.className = "comments-status is-ok";
          status.textContent = t("cSent", "Got it! Your comment appears after review.");
        } else {
          status.className = "comments-status is-error";
          status.textContent = t("cError", "That didn't send. Try again.");
        }
      }

      fetch(ENDPOINT, {
        method: "POST",
        mode: "cors",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: new URLSearchParams(data).toString()
      }).then(function (r) { return r.text(); }).then(function (txt) {
        var ok = true;
        try { ok = JSON.parse(txt).ok !== false; } catch (e) { ok = true; }
        done(ok);
      }).catch(function () {
        fallbackPost(data, done);
      });
    });

    return form;
  }

  function mount(section) {
    if (section.dataset.mounted) return;
    section.dataset.mounted = "1";
    if (!ENDPOINT) return;
    buildForm(section);
    var listHead = el("p", "comments-list-title", t("cListTitle", "What visitors said"));
    var listBox = el("div", "comments-list");
    section.appendChild(listHead);
    section.appendChild(listBox);
    loadList(listBox);
  }

  function start() {
    var sections = [].slice.call(document.querySelectorAll("[data-comments]"));
    if (!sections.length) return;
    if (!("IntersectionObserver" in window)) { sections.forEach(mount); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { mount(e.target); io.unobserve(e.target); }
      });
    }, { rootMargin: "300px" });
    sections.forEach(function (s) { io.observe(s); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
