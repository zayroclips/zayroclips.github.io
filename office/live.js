/* ZAYRO OFFICE — Live activity layer
   يقرأ /office/live.json كل 10 ثواني ويعرض الأنشطة الحية، ويبعت الأحداث للـ3D.
   لو الملف مش موجود أو فشل التحميل: التطبيق بيكمل عادي من غيره. */
(function () {
  'use strict';
  var C = window.OfficeCore;
  var URL_LIVE = 'live.json';
  var POLL_MS = 10000;
  var MAX_EVENTS = 50;
  var KINDS = { task: 'مهمة', handoff: 'تسليم', approval: 'موافقة', build: 'بناء', note: 'ملاحظة' };

  var state = { events: [], updatedAt: null, ok: null, timer: null, feedTimer: null, seen: {}, lastByPerson: {}, manualEvents: [], commitEvents: [] };

  function esc(s) { return C.esc(s == null ? '' : s); }
  function personByName(name) {
    if (!name) return null;
    var list = C.state.people || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].name === name || (list[i].nameEn && list[i].nameEn === name)) return list[i];
    }
    return null;
  }
  function timeAgo(iso) {
    var d = new Date(iso).getTime();
    if (!d) return '';
    var s = Math.max(0, Math.round((Date.now() - d) / 1000));
    if (s < 60) return 'دلوقتي';
    if (s < 3600) return Math.round(s / 60) + ' د';
    if (s < 86400) return Math.round(s / 3600) + ' س';
    return Math.round(s / 86400) + ' ي';
  }


  var STYLE = '#liveStrip{display:flex;align-items:center;gap:10px;background:linear-gradient(90deg,#12121b,#0d0d15);border:1px solid var(--line);border-radius:14px;padding:9px 12px;margin-bottom:12px;font-size:12.5px;color:#ddd7e6;flex-wrap:wrap}' +
    '#liveStrip .live-dot{width:9px;height:9px;border-radius:99px;background:#5a5566;flex:0 0 auto}' +
    '#liveStrip .live-dot.is-on{background:#7ee787;box-shadow:0 0 0 4px #7ee78722;animation:livePulse 1.8s infinite}' +
    '#liveStrip .live-dot.is-off{background:#ff936d}' +
    '#liveStrip .live-title{font-size:12px;color:#fff;letter-spacing:.2px}#liveStrip .live-title em{font-style:normal;color:#8d8798;font-size:10.5px}' +
    '#liveStrip .live-ticker{flex:1 1 200px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#cfc8da}' +
    '#liveStrip .live-actor{color:#68e4ed;font-weight:800}' +
    '#liveStrip .live-kind{background:#ffffff12;border:1px solid #ffffff1a;border-radius:99px;padding:1px 7px;font-size:10px;color:#b9b2c6;font-weight:800}' +
    '#liveStrip .live-ago{color:#7d7689;font-size:10.5px;margin-inline-start:6px}' +
    '.live-row{display:flex;gap:9px;align-items:flex-start;padding:8px 0;border-top:1px solid #ffffff0d;font-size:12.5px}' +
    '.live-row:first-child{border-top:0}.live-row b{color:#fff}.live-row small{display:block;color:#8d8798;font-size:10.5px;margin-top:2px}' +
    '.has-live{position:relative}.has-live:after{content:"";position:absolute;inset-inline-end:6px;top:50%;width:7px;height:7px;margin-top:-3px;border-radius:99px;background:#7ee787;box-shadow:0 0 0 3px #7ee78733}' +
    '@keyframes livePulse{0%,100%{opacity:1}50%{opacity:.45}}' +
    '@media(max-width:760px){#liveStrip{padding:8px 10px;gap:7px}#liveStrip .live-ticker{flex:1 1 100%;order:4;white-space:normal}}';
  function injectStyle() {
    if (document.getElementById('liveStyle')) return;
    var st = document.createElement('style');
    st.id = 'liveStyle'; st.textContent = STYLE;
    document.head.appendChild(st);
  }

  /* ---------- UI ---------- */
  function ensureStrip() {
    var strip = document.getElementById('liveStrip');
    if (strip) return strip;
    var main = document.querySelector('.main');
    if (!main) return null;
    strip = document.createElement('div');
    strip.id = 'liveStrip';
    strip.className = 'live-strip';
    strip.innerHTML =
      '<span class="live-dot" id="liveDot"></span>' +
      '<b class="live-title">الأنشطة الحية <em>/ Live</em></b>' +
      '<div class="live-ticker" id="liveTicker">لسه مفيش أنشطة…</div>' +
      '<button class="btn btn-sm live-all" id="liveAllBtn">عرض الكل</button>';
    main.insertBefore(strip, main.firstChild);
    document.getElementById('liveAllBtn').onclick = showAll;
    return strip;
  }
  function renderStrip() {
    var strip = ensureStrip();
    if (!strip) return;
    var ticker = document.getElementById('liveTicker');
    var dot = document.getElementById('liveDot');
    var latest = state.events[0];
    if (dot) {
      dot.className = 'live-dot' + (state.ok === false ? ' is-off' : (latest ? ' is-on' : ''));
      dot.title = state.ok === false ? 'ملف live.json مش متاح' : 'متصل';
    }
    if (!latest) { ticker.textContent = state.ok === false ? 'الأنشطة الحية غير متاحة دلوقتي' : 'لسه مفيش أنشطة…'; return; }
    ticker.innerHTML = '<span class="live-actor">' + esc(latest.actor || '') + '</span> ' +
      '<span class="live-kind">' + esc(KINDS[latest.kind] || latest.kind || '') + '</span> ' +
      esc(latest.text || '') + ' <span class="live-ago">' + esc(C.fmtTime ? (C.fmtTime(latest.ts) + ' · ' + timeAgo(latest.ts)) : timeAgo(latest.ts)) + '</span>';
  }
  function showAll() {
    var rows = state.events.slice(0, MAX_EVENTS).map(function (e) {
      return '<div class="live-row"><span class="live-kind">' + esc(KINDS[e.kind] || e.kind || '') + '</span>' +
        '<div><b>' + esc(e.actor || '') + '</b> ' + esc(e.text || '') +
        '<small>' + esc(C.fmtDateTime ? C.fmtDateTime(e.ts) : e.ts) + (e.status ? ' · ' + esc(statusLabel(e.status)) : '') + '</small></div></div>';
    }).join('');
    C.openModal('الأنشطة الحية / Live activity',
      (state.ok === false ? '<div class="note-box" style="margin-bottom:10px">ملف live.json مش متاح دلوقتي — التطبيق شغال عادي، والأنشطة هتظهر أول ما الملف يرجع.</div>' : '') +
      (rows || '<div class="k-empty">مفيش أنشطة.</div>'),
      '<button class="btn btn-primary" id="liveClose">تمام</button>');
    document.getElementById('liveClose').onclick = C.closeModal;
  }
  function statusLabel(s) {
    var m = C.STATUS && C.STATUS[s];
    return m ? m.label : s;
  }

  /* ---------- data ---------- */
  function applyTaskUpdate(e) {
    if (!e.task_id || !e.status) return false;
    if (!C.STATUS[e.status]) return false;
    var t = C.task(e.task_id);
    if (!t || t.status === e.status) return false;
    t.status = e.status;
    if (Array.isArray(t.history)) {
      t.history.push({ at: e.ts || new Date().toISOString(), from: t.dept, to: t.dept, by: t.owner, what: 'تحديث لايف: ' + (e.text || ''), next: t.owner });
    }
    C.save(true);
    return true;
  }
  function ingest(events) {
    var changed = false;
    events.forEach(function (e) {
      if (!e || !e.ts) return;
      var key = e.ts + '|' + (e.actor || '') + '|' + (e.text || '');
      if (state.seen[key]) return;
      state.seen[key] = 1;
      if (applyTaskUpdate(e)) changed = true;
      var p = personByName(e.actor);
      if (p) {
        var prev = state.lastByPerson[p.id];
        if (!prev || String(e.ts) >= String(prev.at)) {
          state.lastByPerson[p.id] = { at: e.ts, text: e.text, kind: e.kind };
        }
        if (window.Office3D && window.Office3D.react) {
          try { window.Office3D.react(p.name, e.kind, e.text); } catch (err) {}
        }
      }
    });
    if (changed) {
      if (window.OfficeRender) window.OfficeRender.renderAll();
      if (window.OfficeHooks && window.OfficeHooks.afterSave) window.OfficeHooks.afterSave();
    }
    badge();
  }
  function badge() {
    var list = C.state.people || [];
    var now = Date.now();
    list.forEach(function (p) {
      var last = state.lastByPerson[p.id];
      var fresh = last && (now - new Date(last.at).getTime() < 30 * 60 * 1000);
      document.querySelectorAll('[data-person="' + p.id + '"]').forEach(function (el) {
        el.classList.toggle('has-live', !!fresh);
      });
    });
  }

  function mergeSources() {
    var base = state.manualEvents || [];
    var feed = state.commitEvents || [];
    var seen = {}, all = [];
    base.concat(feed).forEach(function (e) {
      if (!e || !e.ts) return;
      var k = e.ts + '|' + (e.actor || '') + '|' + (e.text || '');
      if (seen[k]) return;
      seen[k] = 1;
      all.push(e);
    });
    all.sort(function (a, b) { return String(b.ts || '').localeCompare(String(a.ts || '')); });
    state.events = all.slice(0, MAX_EVENTS);
    renderStrip();
    ingest(state.events);
  }

  function poll() {
    if (document.hidden) return;
    var url = URL_LIVE + '?t=' + Date.now();
    fetch(url, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (data) {
        var list = (data && Array.isArray(data.events)) ? data.events.slice() : [];
        list.sort(function (a, b) { return String(b.ts || '').localeCompare(String(a.ts || '')); });
        state.ok = true;
        state.updatedAt = data.updated_at || null;
        state.manualEvents = list;
        mergeSources();
      })
      .catch(function () {
        state.ok = false;
        renderStrip();
      });
  }

  /* فيد الكوميتات: الشغل الحقيقي على الريبو بيتحول لأحداث لايف من غير ما حد يفتكر.
     GitHub API عام من غير توكن — بنسأل كل 5 دقايق عشان حدود المعدل. */
  var REPO = 'zayroclips/zayroclips.github.io';
  var FEED_MS = 5 * 60 * 1000;
  function commitEvent(c) {
    var cm = c.commit || {};
    var msg = String((cm.message || '')).split('\n')[0].slice(0, 90);
    var when = (cm.author && cm.author.date) || (cm.committer && cm.committer.date) || null;
    if (!when || !msg) return null;
    return { ts: when, actor: 'عبده', kind: 'build', text: 'رفع تحديث: ' + msg, source: 'commit', sha: String(c.sha || '').slice(0, 7) };
  }
  function pollCommits() {
    if (document.hidden) return;
    fetch('https://api.github.com/repos/' + REPO + '/commits?path=office&per_page=15', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (list) {
        if (!Array.isArray(list)) return;
        state.commitEvents = list.map(commitEvent).filter(Boolean);
        mergeSources();
      })
      .catch(function () {});
  }

  function ensureOrg() {
    var s = C.state;
    if (!s || !Array.isArray(s.people)) return;
    var changed = false;
    if (!Array.isArray(s.departments)) s.departments = [];
    var hasIt = s.departments.some(function (d) { return d.id === 'it'; });
    if (!hasIt) {
      s.departments.push({ id: 'it', name: 'تكنولوجيا المعلومات', nameEn: 'IT', color: '#68e4ed' });
      changed = true;
    }
    var me = s.people.filter(function (p) { return p.name === 'عبده'; })[0];
    if (!me) {
      s.people.push({
        id: 'p-abdou', name: 'عبده', title: 'مدير تكنولوجيا المعلومات / IT Manager', dept: 'it',
        type: 'ai', availability: 'available', sample: false, color: '#68e4ed',
        resp: ['مراجعة وتنظيم كل الشغل التفاعلي واللايف بين الأقسام والمواقع والأدوات', 'النشر والاختبار بعد كل تعديل', 'تحديث الأنشطة الحية والتقارير'],
        delivers: { to: 'الوكيل — الإدارة', what: 'نسخة لايف + تقرير اللي اتعمل واللي مكسور' },
        lastUpdate: 'شغال على المقر 2.0 (9 ديسمبر)'
      });
      changed = true;
    } else {
      if (me.title !== 'مدير تكنولوجيا المعلومات / IT Manager') { me.title = 'مدير تكنولوجيا المعلومات / IT Manager'; changed = true; }
      if (me.dept !== 'it') { me.dept = 'it'; changed = true; }
    }
    var sup = s.people.filter(function (p) { return p.name === 'مساعد الدعم الفني'; })[0];
    if (!sup) {
      s.people.push({
        id: 'p-support', name: 'مساعد الدعم الفني', title: 'دعم فني / Technical Support', dept: 'it',
        type: 'ai', availability: 'available', sample: false, color: '#68e4ed',
        resp: ['متابعة الأعطال والشكاوى التقنية', 'اختبار الصفحات والأدوات بعد كل نشر', 'تنفيذ طلبات الدعم من باقي الأقسام'],
        delivers: { to: 'عبده — IT', what: 'تقرير أعطال + حالة كل أداة' },
        lastUpdate: 'اتضاف 9 ديسمبر'
      });
      changed = true;
    }
    if (!changed) return;
    C.save(true);
    if (window.OfficeRender) window.OfficeRender.renderAll();
    if (window.OfficeHooks && window.OfficeHooks.afterSave) window.OfficeHooks.afterSave();
    if (window.Office3D && window.Office3D.ready && window.OfficeUI && window.OfficeUI.mode === '3d') {
      try { window.Office3D.sync(); } catch (e) {}
    }
  }
  function init() {
    injectStyle();
    ensureOrg();
    ensureStrip();
    renderStrip();
    poll();
    pollCommits();
    if (state.timer) clearInterval(state.timer);
    state.timer = setInterval(poll, POLL_MS);
    if (state.feedTimer) clearInterval(state.feedTimer);
    state.feedTimer = setInterval(pollCommits, FEED_MS);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { poll(); pollCommits(); } });
    window.OfficeHooks = window.OfficeHooks || {};
    var oldHook = window.OfficeHooks.afterSave;
    window.OfficeHooks.afterSave = function () { if (oldHook) oldHook(); badge(); };
  }

  window.OfficeLive = {
    refresh: poll,
    /* لما الـ3D يبقى جاهز: تفاعل مع أحدث حدث لايف لسه طازة (آخر 4 دقايق) */
    replayLatest: function () {
      var evs = (state.events || []).slice().sort(function (a, b) { return String(b.ts).localeCompare(String(a.ts)); });
      var now = Date.now();
      for (var i = 0; i < evs.length; i++) {
        var e = evs[i], t = Date.parse(e.ts);
        if (!isFinite(t) || now - t > 4 * 60 * 1000) continue;
        var p = personByName(e.actor);
        if (p && window.Office3D && window.Office3D.react) {
          try { window.Office3D.react(p.name, e.kind, e.text); return true; } catch (err) {}
        }
      }
      return false;
    },
    events: function () { return state.events; },
    lastFor: function (personId) { return state.lastByPerson[personId] || null; },
    status: function () { return { ok: state.ok, updatedAt: state.updatedAt, count: state.events.length, commits: (state.commitEvents || []).length }; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
