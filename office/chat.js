/* ZAYRO OFFICE — Live chat tab (encrypted at rest)
   الملف اللي بيتقرأ: office/chat.enc.json (مشفر AES-GCM).
   المفتاح بيتعمل من الكود اللي في ?k= (PBKDF2). من غير الكود: مفيش تحميل للملف ومفيش عرض لأي رسالة.
   كل 10 ثواني بـno-store، وسكرول تلقائي لآخر رسالة. */
(function () {
  'use strict';
  var C = window.OfficeCore;
  var FILE = 'chat-9f3c1d7a4b2e6c85.json';
  var POLL_MS = 10000;
  var SALT = 'zayro-office-chat-v1';
  var ITER = 150000;
  var MAX_SHOW = 300;

  var state = { code: null, key: null, messages: [], updatedAt: null, ok: null, locked: true, timer: null, view: null, body: null };

  function esc(s) { return (C && C.esc) ? C.esc(s == null ? '' : s) : String(s == null ? '' : s); }
  function b64ToBuf(b64) {
    var bin = atob(b64), len = bin.length, out = new Uint8Array(len);
    for (var i = 0; i < len; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  }

  /* ---------- الكود ---------- */
  function readCode() {
    var q = '';
    try { q = new URLSearchParams(location.search).get('k') || ''; } catch (e) { q = ''; }
    var stored = '';
    try { stored = localStorage.getItem('office.chat.k') || ''; } catch (e) {}
    var code = q || stored;
    if (q) { try { localStorage.setItem('office.chat.k', q); } catch (e) {} }
    return code || null;
  }

  function deriveKey(code) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(code), { name: 'PBKDF2' }, false, ['deriveKey'])
      .then(function (base) {
        return crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: enc.encode(SALT), iterations: ITER, hash: 'SHA-256' },
          base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
        );
      });
  }

  function decrypt(payload) {
    if (!state.key || !payload || !payload.iv || !payload.data) return Promise.reject(new Error('bad payload'));
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(b64ToBuf(payload.iv)) }, state.key, b64ToBuf(payload.data))
      .then(function (buf) { return JSON.parse(new TextDecoder().decode(buf)); });
  }

  /* ---------- الشكل ---------- */
  function injectStyle() {
    if (document.getElementById('chatStyle')) return;
    var st = document.createElement('style');
    st.id = 'chatStyle';
    st.textContent =
      '.chat-wrap{display:flex;flex-direction:column;gap:10px;background:#0f0f17;border:1px solid var(--line);border-radius:14px;padding:12px}' +
      '.chat-meta{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11.5px;color:#8d8695}' +
      '.chat-feed{display:flex;flex-direction:column;gap:8px;max-height:62vh;overflow:auto;padding:4px 2px;scroll-behavior:smooth}' +
      '.chat-row{display:flex;flex-direction:column;max-width:78%}' +
      '.chat-row.me{align-self:flex-start}' +
      '.chat-row.them{align-self:flex-end;align-items:flex-end}' +
      '.chat-name{font-size:10.5px;color:#8d8695;margin:0 6px 3px}' +
      '.chat-bubble{background:#1a1a26;border:1px solid #ffffff12;border-radius:14px;padding:9px 12px;font-size:13px;line-height:1.8;color:#e6e0ee;white-space:pre-line;word-break:break-word}' +
      '.chat-row.me .chat-bubble{background:#ff4d9d1f;border-color:#ff4d9d55;color:#ffe3f0}' +
      '.chat-row.them .chat-bubble{background:#68e4ed1a;border-color:#68e4ed4d;color:#dff8fb}' +
      '.chat-time{font-size:10px;color:#6f6879;margin:3px 6px 0}' +
      '.chat-locked{display:flex;flex-direction:column;align-items:center;gap:8px;padding:34px 16px;text-align:center;background:#0f0f17;border:1px solid var(--line);border-radius:14px}' +
      '.chat-locked b{font-size:15px;color:#fff}.chat-locked span{font-size:12.5px;color:#9a93a6;line-height:1.9}' +
      '.chat-empty{padding:26px 16px;text-align:center;color:#9a93a6;font-size:12.5px;line-height:1.9}' +
      '@media(max-width:760px){.chat-feed{max-height:58vh}.chat-row{max-width:88%}}';
    document.head.appendChild(st);
  }

  function ensureView() {
    if (document.getElementById('view-chat')) return;
    var main = document.querySelector('.main');
    if (!main) return;
    var sec = document.createElement('section');
    sec.className = 'view';
    sec.id = 'view-chat';
    sec.innerHTML =
      '<div class="view-head"><h2>الشات <em>/ Chat</em></h2><p class="view-sub">محادثة الشغل الحية — مقفولة بكود الوصول.</p></div>' +
      '<div id="chatBody"></div>';
    main.appendChild(sec);
    state.view = sec;
    state.body = document.getElementById('chatBody');
  }

  function ensureTabs() {
    var tabs = document.getElementById('tabs');
    if (tabs && !tabs.querySelector('[data-view="chat"]')) {
      var b = document.createElement('button');
      b.className = 'tab';
      b.setAttribute('data-view', 'chat');
      b.innerHTML = 'الشات <em>/ Chat</em>';
      var rep = tabs.querySelector('[data-view="reports"]');
      if (rep && rep.nextSibling) tabs.insertBefore(b, rep.nextSibling);
      else tabs.appendChild(b);
    }
    var mob = document.getElementById('mobileNav');
    if (mob && !mob.querySelector('[data-view="chat"]')) {
      var m = document.createElement('button');
      m.setAttribute('data-view', 'chat');
      m.textContent = 'الشات';
      mob.insertBefore(m, mob.querySelector('[data-view="settings"]') || null);
    }
  }

  function timeAgo(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var s = Math.floor((Date.now() - d.getTime()) / 1000);
    if (s < 45) return 'دلوقتي';
    var m = Math.floor(s / 60);
    if (m < 60) return 'من ' + m + ' دقيقة';
    var h = Math.floor(m / 60);
    if (h < 24) return 'من ' + h + ' ساعة';
    return 'من ' + Math.floor(h / 24) + ' يوم';
  }

  function fmtStamp(iso) {
    if (C && C.fmtDateTime) return C.fmtDateTime(iso);
    return iso || '';
  }

  function lockedHtml() {
    return '<div class="chat-locked"><b>الشات مقفول</b>' +
      '<span>افتح الصفحة بالكود: <code>?k=...</code> عشان تشوف المحادثة. من غير الكود مفيش أي رسالة بتتحمل.</span></div>';
  }

  function render() {
    if (!state.body) return;
    if (state.locked) { state.body.innerHTML = lockedHtml(); return; }
    var msgs = state.messages.slice(-MAX_SHOW);
    var head = '<div class="chat-wrap"><div class="chat-meta"><span>آخر تحديث: ' +
      (state.updatedAt ? esc(timeAgo(state.updatedAt)) : '—') + '</span><span>' + esc(msgs.length) + ' رسالة</span></div>';
    var feed;
    if (!msgs.length) {
      feed = '<div class="chat-empty">مفيش رسائل لسه. أول ما الشغل يبدأ، المحادثة هتظهر هنا أوتوماتيك.</div>';
    } else {
      feed = '<div class="chat-feed" id="chatFeed">' + msgs.map(function (m) {
        var me = m.from === 'user';
        return '<div class="chat-row ' + (me ? 'them' : 'me') + '">' +
          '<div class="chat-name">' + esc(m.name || (me ? 'المالك' : 'الإدارة')) + '</div>' +
          '<div class="chat-bubble">' + esc(m.text || '') + '</div>' +
          '<div class="chat-time">' + esc(fmtStamp(m.ts)) + '</div></div>';
      }).join('') + '</div>';
    }
    state.body.innerHTML = head + feed + '</div>';
    var f = document.getElementById('chatFeed');
    if (f) f.scrollTop = f.scrollHeight;
  }

  /* ---------- التحميل ---------- */
  function poll() {
    if (state.locked || document.hidden) return;
    fetch(FILE + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (payload) {
        /* الملف ممكن يكون مشفر {iv,data} أو صريح {messages}. الاتنين مدعومين. */
        if (payload && payload.iv && payload.data) {
          return decrypt(payload).then(function (data) {
            state.ok = true;
            state.updatedAt = (data && data.updated_at) || payload.updated_at || null;
            state.messages = (data && Array.isArray(data.messages)) ? data.messages.slice() : [];
            render();
          });
        }
        state.ok = true;
        state.updatedAt = (payload && payload.updated_at) || null;
        state.messages = (payload && Array.isArray(payload.messages)) ? payload.messages.slice() : [];
        render();
      })
      .catch(function (e) {
        state.ok = false;
        state.messages = [];
        if (state.body) {
          state.body.innerHTML = '<div class="chat-empty">مفيش محادثة متاحة دلوقتي.<br><span style="font-size:11px;color:#6f6879">لو الكود غلط أو الملف لسه مرفوعش، هتظهر أول ما يبقى جاهز.</span></div>';
        }
      });
  }

  function unlock() {
    state.code = readCode();
    if (!state.code || !window.crypto || !crypto.subtle) { state.locked = true; render(); return; }
    deriveKey(state.code).then(function (k) {
      state.key = k;
      state.locked = false;
      render();
      poll();
      if (state.timer) clearInterval(state.timer);
      state.timer = setInterval(poll, POLL_MS);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) poll(); });
    }).catch(function () { state.locked = true; render(); });
  }

  function init() {
    injectStyle();
    ensureView();
    ensureTabs();
    render();
    unlock();
    if (window.OfficeUI && !window.OfficeUI.__chatWrapped) {
      var oldGo = window.OfficeUI.go;
      window.OfficeUI.go = function (v) {
        if (v === 'chat') {
          document.querySelectorAll('.view').forEach(function (el) { el.classList.toggle('is-active', el.id === 'view-chat'); });
          document.querySelectorAll('.tab, .mobilenav button').forEach(function (el) { el.classList.toggle('is-active', el.getAttribute('data-view') === 'chat'); });
          window.OfficeUI.view = 'chat';
          render();
          if (!state.locked) poll();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        if (oldGo) oldGo(v);
      };
      window.OfficeUI.__chatWrapped = true;
    }
  }

  window.OfficeChat = {
    refresh: poll,
    state: function () { return { locked: state.locked, ok: state.ok, updatedAt: state.updatedAt, count: state.messages.length }; },
    render: render
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
