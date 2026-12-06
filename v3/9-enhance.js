/* ZAYRO CLIPS 3.0 — enhancement layer.
   Adds: loading screen, custom cursor, optional sound, theme switch,
   share, featured-from-newest, stats fallback, games filters,
   community panels and the extended translation layer. */
(() => {
  "use strict";
  const cfg = window.ZAYRO_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} }
  };

  /* ---------- 1. translations ---------- */
  const dict = (window.ZAYRO_I18N = window.ZAYRO_I18N || {});
  const loading = {};
  function lang() { return document.documentElement.lang || "en"; }
  function ensureLang(l, cb) {
    if (dict[l] || l === "en") return cb();
    if (loading[l]) return;
    loading[l] = 1;
    const s = document.createElement("script");
    s.src = "lang/" + l + ".js";
    s.onload = () => { loading[l] = 0; cb(); };
    s.onerror = () => { loading[l] = 0; };
    document.head.appendChild(s);
  }
  function applyLang() {
    const l = lang();
    ensureLang(l, () => paint(l));
  }
  function paint(l) {
    const t = dict[l] || dict.en || {};
    const base = dict.en || {};
    $$("[data-i18n]").forEach(el => {
      const key = el.dataset.i18n;
      const val = t[key] || base[key];
      if (val) el.textContent = val;
    });
    $$("[data-i18n-ph]").forEach(el => {
      const key = el.dataset.i18nPh;
      const val = t[key] || base[key];
      if (val) el.setAttribute("placeholder", val);
    });
    $$("[data-i18n-label]").forEach(el => {
      const key = el.dataset.i18nLabel;
      const val = t[key] || base[key];
      if (val) el.setAttribute("aria-label", val);
    });
  }
  function watchLanguage() {
    const sel = $("#languageSelect");
    if (sel) sel.addEventListener("change", () => setTimeout(applyLang, 0));
  }

  /* ---------- 2. loading screen ---------- */
  function hideLoader() {
    const el = $("#bootScreen");
    if (!el) return;
    el.classList.add("done");
    setTimeout(() => el.remove(), 600);
  }

  /* ---------- 3. theme ---------- */
  function initTheme() {
    const saved = store.get("zayro-theme", "");
    if (saved) document.documentElement.dataset.theme = saved;
    const btn = $("#themeToggle");
    if (!btn) return;
    const paint = () => {
      const dark = document.documentElement.dataset.theme !== "light";
      btn.textContent = dark ? "☾" : "☀";
      btn.setAttribute("aria-pressed", String(!dark));
    };
    paint();
    btn.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      document.documentElement.dataset.theme = next;
      store.set("zayro-theme", next);
      paint();
      blip(next === "light" ? 660 : 440);
    });
  }

  /* ---------- 4. sound (off by default) ---------- */
  let audioCtx = null;
  function blip(freq = 520) {
    if (store.get("zayro-sound", "off") !== "on") return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "triangle"; o.frequency.value = freq;
      g.gain.value = 0.045;
      o.connect(g).connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + 0.09);
    } catch {}
  }
  function initSound() {
    const btn = $("#soundToggle");
    if (!btn) return;
    const paint = () => {
      const on = store.get("zayro-sound", "off") === "on";
      btn.textContent = on ? "♪" : "♪̸";
      btn.setAttribute("aria-pressed", String(on));
      btn.classList.toggle("muted", !on);
    };
    paint();
    btn.addEventListener("click", () => {
      store.set("zayro-sound", store.get("zayro-sound", "off") === "on" ? "off" : "on");
      paint();
      blip(720);
    });
    document.addEventListener("click", e => {
      if (e.target.closest("button, a, .clip-card, .post-card")) blip(540);
    }, true);
  }

  /* ---------- 5. custom cursor ---------- */
  function initCursor() {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const dot = document.createElement("div");
    const ring = document.createElement("div");
    dot.className = "cursor-dot"; ring.className = "cursor-ring";
    document.body.append(dot, ring);
    document.documentElement.classList.add("has-cursor");
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    addEventListener("pointermove", e => {
      x = e.clientX; y = e.clientY;
      dot.style.transform = `translate(${x}px, ${y}px)`;
      const hot = e.target.closest("a, button, .clip-card, .post-card, input, select");
      ring.classList.toggle("hot", !!hot);
    });
    (function loop() {
      rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      requestAnimationFrame(loop);
    })();
    addEventListener("pointerdown", () => ring.classList.add("press"));
    addEventListener("pointerup", () => ring.classList.remove("press"));
  }

  /* ---------- 6. share ---------- */
  function toast(msg) {
    let t = $("#zayroToast");
    if (!t) { t = document.createElement("div"); t.id = "zayroToast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("show"), 2200);
  }
  function shareUrl(url, title) {
    const data = { title: title || "ZAYRO CLIPS", text: title || "ZAYRO CLIPS", url };
    if (navigator.share) { navigator.share(data).catch(() => {}); return; }
    navigator.clipboard?.writeText(url).then(
      () => toast((dict[lang()] || dict.en)?.shareCopied || "Link copied"),
      () => toast(url)
    );
  }
  function initShare() {
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-share]");
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      const card = b.closest(".clip-card, .post-card");
      const id = card?.dataset.video;
      const url = id ? `https://youtube.com/shorts/${id}` : (card?.dataset.url || location.href);
      shareUrl(url, card?.dataset.title || document.title);
    }, true);
  }

  /* ---------- 7. featured = newest clip ---------- */
  function initFeatured() {
    const v = (cfg.videos || [])[0];
    const box = $("#featuredCard");
    if (!v || !box) return;
    const id = (v.url || "").match(/(?:shorts\/|v=)([\w-]{6,})/)?.[1] || "";
    const img = id ? `https://i.ytimg.com/vi/${id}/maxresdefault.jpg` : "";
    box.innerHTML = `
      <a class="featured-shot" href="${v.url}" target="_blank" rel="noopener">
        ${img ? `<img src="${img}" alt="" loading="lazy" onerror="this.src='https://i.ytimg.com/vi/${id}/hqdefault.jpg'">` : ""}
        <span class="featured-play">▶</span>
        <span class="featured-tag">${v.type || "CLIP"}</span>
      </a>
      <p class="featured-title">${v.title || ""}</p>
      <div class="featured-actions">
        <button type="button" class="btn ghost" data-share data-url="${v.url}">↗ SHARE</button>
        <a class="btn primary" href="${v.url}" target="_blank" rel="noopener">WATCH ↗</a>
      </div>`;
  }

  /* ---------- 8. stats fallback ---------- */
  function initStats() {
    const fb = (cfg.channel || {}).statsFallback;
    if (!fb) return;
    const set = (k, v) => { const el = $(`[data-stat="${k}"]`); if (el && (el.textContent === "—" || !el.textContent.trim())) el.textContent = v; };
    set("subscribers", Number(fb.subscribers).toLocaleString());
    set("views", Number(fb.views).toLocaleString());
    set("videos", Number(fb.videos).toLocaleString());
    const up = $("#updatedAt"); if (up && up.textContent === "—") up.textContent = fb.asOf || "";
    const note = $("#statsStatus");
    if (note) note.textContent = `Saved snapshot from ${fb.asOf}. Add a YouTube API key in config.js for live numbers.`;
  }

  /* ---------- 9. games filter ---------- */
  function initGames() {
    const list = cfg.games || [];
    const bar = $("#filterList");
    if (bar && list.length) {
      const have = $$("#filterList [data-filter]").map(b => b.dataset.filter);
      list.forEach(g => {
        if (have.includes(g)) return;
        const b = document.createElement("button");
        b.className = "filter-chip"; b.dataset.filter = g; b.textContent = g.toUpperCase();
        bar.insertBefore(b, bar.lastElementChild);
      });
    }
  }

  /* ---------- 10. community ---------- */
  function initCommunity() {
    const box = $("#pollOptions");
    const poll = (cfg.community || {}).poll;
    if (box && poll) {
      const voted = store.get("zayro-vote", "");
      box.innerHTML = poll.options.map(o =>
        `<button type="button" class="poll-option ${voted === o ? "selected" : ""}" data-vote="${o}"><span>${o}</span><b>${voted === o ? "✓" : "+"}</b></button>`
      ).join("");
      box.addEventListener("click", e => {
        const b = e.target.closest("[data-vote]"); if (!b) return;
        store.set("zayro-vote", b.dataset.vote);
        $$("#pollOptions .poll-option").forEach(x => {
          x.classList.toggle("selected", x === b);
          x.querySelector("b").textContent = x === b ? "✓" : "+";
        });
        blip(620);
      });
    }
    const best = $("#bestClipOptions");
    if (best) {
      const clips = (cfg.videos || []).slice(0, 4);
      const picked = store.get("zayro-bestclip", "");
      best.innerHTML = clips.map(v =>
        `<button type="button" class="poll-option ${picked === v.title ? "selected" : ""}" data-best="${(v.title || "").replace(/"/g, "&quot;")}"><span>${v.title || v.type}</span><b>${picked === v.title ? "✓" : "+"}</b></button>`
      ).join("");
      best.addEventListener("click", e => {
        const b = e.target.closest("[data-best]"); if (!b) return;
        store.set("zayro-bestclip", b.dataset.best);
        $$("#bestClipOptions .poll-option").forEach(x => {
          x.classList.toggle("selected", x === b);
          x.querySelector("b").textContent = x === b ? "✓" : "+";
        });
        blip(600);
      });
    }

    const weekly = $("#weeklyOptions");
    const wk = (cfg.community || {}).weeklyPoll;
    if (weekly && wk) {
      const key = "zayro-weekly-" + (wk.id || "w1");
      const voted = store.get(key, "");
      weekly.innerHTML = wk.options.map(o =>
        `<button type="button" class="poll-option ${voted === o ? "selected" : ""}" data-weekly="${o}"><span>${o}</span><b>${voted === o ? "✓" : "+"}</b></button>`
      ).join("");
      weekly.addEventListener("click", e => {
        const b = e.target.closest("[data-weekly]"); if (!b) return;
        store.set(key, b.dataset.weekly);
        $$("#weeklyOptions .poll-option").forEach(x => {
          x.classList.toggle("selected", x === b);
          x.querySelector("b").textContent = x === b ? "✓" : "+";
        });
        blip(640);
      });
    }

    const rateRow = $("#rateRow");
    if (rateRow) {
      const saved = Number(store.get("zayro-rate", "0"));
      const paintStars = n => $$("#rateRow button").forEach((b, i) => b.classList.toggle("on", i < n));
      rateRow.innerHTML = [1, 2, 3, 4, 5].map(n => `<button type="button" data-rate="${n}" aria-label="${n} of 5">★</button>`).join("");
      paintStars(saved);
      rateRow.addEventListener("click", e => {
        const b = e.target.closest("[data-rate]"); if (!b) return;
        const n = Number(b.dataset.rate);
        store.set("zayro-rate", n);
        paintStars(n);
        const st = $("#rateStatus");
        if (st) st.textContent = `${n} / 5 saved on this device. Thanks for the feedback.`;
        blip(680);
      });
      if (saved) { const st = $("#rateStatus"); if (st) st.textContent = `${saved} / 5 saved on this device.`; }
    }

    const form = $("#ideaForm");
    if (form) form.addEventListener("submit", e => {
      e.preventDefault();
      const val = $("#ideaInput").value.trim(); if (!val) return;
      const list = JSON.parse(store.get("zayro-ideas", "[]"));
      list.unshift({ idea: val, at: new Date().toISOString() });
      store.set("zayro-ideas", JSON.stringify(list.slice(0, 20)));
      $("#ideaInput").value = "";
      const st = $("#ideaStatus"); if (st) st.textContent = "Saved on this device. Use the form below to send it to the channel owner.";
      blip(700);
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    watchLanguage();
    applyLang();
    initTheme(); initSound(); initCursor(); initShare();
    initFeatured(); initStats(); initGames(); initCommunity();
    setTimeout(applyLang, 60);
    setTimeout(applyLang, 400);
    hideLoader();
    window.addEventListener("load", () => setTimeout(hideLoader, 300));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
