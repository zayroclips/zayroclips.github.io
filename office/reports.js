/* ZAYRO OFFICE — Reports (daily / weekly) from /office/reports.json */
(function () {
  'use strict';
  var C = window.OfficeCore;
  var state = { daily: [], weekly: [], ok: null, loaded: false };
  function esc(s) { return C.esc(s == null ? '' : s); }
  function ensureView() {
    var main = document.querySelector('.main');
    if (!main) return;
    if (!document.getElementById('view-reports')) {
      var sec = document.createElement('section');
      sec.className = 'view';
      sec.id = 'view-reports';
      sec.innerHTML = '<div class="view-head"><h2>التقارير <em>/ Reports</em></h2>' +
        '<div class="view-tools"><button class="btn" id="reportsRefresh">تحديث / Refresh</button></div></div>' +
        '<div id="reportsBody"></div>';
      main.appendChild(sec);
    }
    var tabs = document.getElementById('tabs');
    if (tabs && !tabs.querySelector('[data-view="reports"]')) {
      var b = document.createElement('button');
      b.className = 'tab';
      b.setAttribute('data-view', 'reports');
      b.innerHTML = 'التقارير <em>/ Reports</em>';
      tabs.appendChild(b);
    }
    var mob = document.getElementById('mobileNav');
    if (mob && !mob.querySelector('[data-view="reports"]')) {
      var m = document.createElement('button');
      m.setAttribute('data-view', 'reports');
      m.textContent = 'التقارير';
      mob.insertBefore(m, mob.querySelector('[data-view="settings"]') || null);
    }
  }
  function card(item, kind) {
    var head = kind === 'daily' ? esc(item.date || '') : esc(item.week || '');
    return '<article class="rep-card"><div class="rep-head"><b>' + esc(item.title || '') + '</b><span class="chip">' + head + '</span></div>' +
      '<div class="rep-body">' + esc(item.body || '') + '</div></article>';
  }
  function render() {
    var host = document.getElementById('reportsBody');
    if (!host) return;
    var note = state.ok === false ? '<div class="note-box" style="margin-bottom:12px">ملف reports.json مش متاح دلوقتي — التطبيق شغال عادي، والتقارير هتظهر أول ما الملف يرجع.</div>' : '';
    var daily = state.daily.slice(0, 7);
    var weekly = state.weekly.slice(0, 4);
    var html = note;
    html += '<section class="ent-card"><h3>التقارير اليومية <em>/ Daily</em></h3>' +
      (daily.length ? daily.map(function (d) { return card(d, 'daily'); }).join('') : '<div class="k-empty">مفيش تقارير يومية لسه.</div>') + '</section>';
    html += '<section class="ent-card" style="margin-top:12px"><h3>التقارير الأسبوعية <em>/ Weekly</em></h3>' +
      (weekly.length ? weekly.map(function (d) { return card(d, 'weekly'); }).join('') : '<div class="k-empty">مفيش تقارير أسبوعية لسه.</div>') + '</section>';
    host.innerHTML = html;
  }
  function load() {
    return fetch('reports.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (d) {
        state.ok = true;
        state.loaded = true;
        state.daily = (Array.isArray(d.daily) ? d.daily.slice() : []).sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
        state.weekly = (Array.isArray(d.weekly) ? d.weekly.slice() : []).sort(function (a, b) { return String(b.week || '').localeCompare(String(a.week || '')); });
        render();
      })
      .catch(function () { state.ok = false; state.loaded = true; render(); });
  }
  function injectStyle() {
    if (document.getElementById('repStyle')) return;
    var st = document.createElement('style');
    st.id = 'repStyle';
    st.textContent = '.rep-card{background:#0f0f17;border:1px solid var(--line);border-inline-start:2px solid #68e4ed;border-radius:12px;padding:11px 13px;margin-bottom:9px}' +
      '.rep-card:last-child{margin-bottom:0}.rep-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}' +
      '.rep-head b{color:#fff;font-size:13.5px}.rep-body{white-space:pre-line;color:#d5cfdf;font-size:12.5px;line-height:1.85}' +
      '@media(max-width:760px){.rep-body{font-size:12px;line-height:1.9}}';
    document.head.appendChild(st);
  }
  function init() {
    injectStyle();
    ensureView();
    render();
    load();
    var oldGo = window.OfficeUI && window.OfficeUI.go;
    if (window.OfficeUI && !window.OfficeUI.__reportsWrapped) {
      window.OfficeUI.go = function (v) {
        if (v === 'reports') {
          document.querySelectorAll('.view').forEach(function (el) { el.classList.toggle('is-active', el.id === 'view-reports'); });
          document.querySelectorAll('.tab, .mobilenav button').forEach(function (el) { el.classList.toggle('is-active', el.getAttribute('data-view') === 'reports'); });
          window.OfficeUI.view = 'reports';
          render();
          load();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        if (oldGo) oldGo(v);
      };
      window.OfficeUI.__reportsWrapped = true;
    }
    document.addEventListener('click', function (e) {
      if (e.target.closest('#reportsRefresh')) { load(); C.toast('بيحدّث التقارير'); }
    });
  }
  window.OfficeReports = { load: load, state: function () { return state; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
