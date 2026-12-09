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
  function statusClass(st) {
    if (st === 'سليم') return 'ok';
    if (st === 'مكسور') return 'bad';
    return 'warn';
  }
  function reviewSection() {
    var areas = state.interactive || [];
    var broken = state.broken || [];
    var rows = areas.map(function (a) {
      return '<tr><td>' + esc(a.area || '') + '</td>' +
        '<td><span class="rep-status ' + statusClass(a.status) + '">' + esc(a.status || '—') + '</span></td>' +
        '<td>' + esc(a.note || '') + '</td>' +
        '<td>' + esc(a.by || '') + (a.checked_at ? ' · ' + esc(a.checked_at) : '') + '</td></tr>';
    }).join('');
    var who = state.events.slice(0, 12).filter(function (e) {
      return ['build', 'task', 'note', 'handoff', 'approval'].indexOf(e.kind) !== -1;
    }).map(function (e) {
      return '<div class="rep-who"><b>' + esc(e.actor || '') + '</b> <span class="chip">' + esc(e.kind) + '</span> ' + esc(e.text || '') +
        '<small>' + esc(e.ts || '') + '</small></div>';
    }).join('');
    var brokenHtml = broken.length ? broken.map(function (b) {
      return '<div class="rep-broken"><b>' + esc(b.area || '') + '</b> ' + esc(b.note || '') + '</div>';
    }).join('') : '<div class="k-empty">مفيش حاجة مكسورة مسجلة.</div>';
    return '<section class="ent-card" style="margin-top:12px"><h3>مراجعة الشغل التفاعلي واللايف <em>/ Interactive &amp; live review</em></h3>' +
      '<p class="ent-sub">حالة كل صفحة وأداة في المقر، مين عمل إيه، وأي حاجة مكسورة. المسؤول: عبده — مدير تكنولوجيا المعلومات.</p>' +
      (rows ? '<table class="ent-table"><thead><tr><th>الصفحة / الأداة</th><th>الحالة</th><th>ملاحظة</th><th>آخر مراجعة</th></tr></thead><tbody>' + rows + '</tbody></table>'
            : '<div class="k-empty">مفيش مراجعة مسجلة لسه.</div>') +
      '<h4 style="margin-top:14px">مين عمل إيه</h4>' + (who || '<div class="k-empty">مفيش أحداث.</div>') +
      '<h4 style="margin-top:14px">أي حاجة مكسورة</h4>' + brokenHtml +
      '</section>';
  }
  function card(item, kind) {
    var head = kind === 'daily' ? esc(C.fmtDate ? C.fmtDate(item.date || '') : (item.date || '')) : esc(item.week || '');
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
    html += reviewSection();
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
        state.interactive = Array.isArray(d.interactive) ? d.interactive.slice() : [];
        state.broken = Array.isArray(d.broken) ? d.broken.slice() : [];
        state.events = Array.isArray(d.events) ? d.events.slice(0, 20) : (window.OfficeLive ? OfficeLive.events() : []);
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
      '@media(max-width:760px){.rep-body{font-size:12px;line-height:1.9}}' +
      '.rep-status{display:inline-block;border-radius:99px;padding:1px 8px;font-size:10.5px;font-weight:800;border:1px solid}' +
      '.rep-status.ok{color:#7ee787;background:#7ee7871a;border-color:#7ee78744}' +
      '.rep-status.warn{color:#ffd166;background:#ffd1661a;border-color:#ffd16644}' +
      '.rep-status.bad{color:#ff9bc4;background:#ff4d9d1a;border-color:#ff4d9d44}' +
      '.rep-who{font-size:12.5px;color:#d5cfdf;padding:6px 0;border-top:1px solid #ffffff0d}.rep-who:first-child{border-top:0}' +
      '.rep-who small{display:block;color:#7d7689;font-size:10px;margin-top:2px}' +
      '.rep-broken{background:#ff4d9d12;border:1px solid #ff4d9d33;border-radius:10px;padding:8px 10px;font-size:12px;color:#ffc0d8;margin-bottom:6px}';
    document.head.appendChild(st);
  }
  function init() {
    load();
    try { injectStyle(); } catch (e) {}
    try { ensureView(); } catch (e) {}
    try { render(); } catch (e) {}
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
