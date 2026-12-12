/* ============================================================
   ZAYRO VIRTUAL HQ 2.0 — ENTERPRISE EDITION · shell + zones + analytics
   Loaded after the office modules; never replaces existing behaviour.
   ============================================================ */
(function () {
  'use strict';
  var C = window.OfficeCore;
  if (!C) return;
  function S() { return C.state; }
  function esc(v) { return C.esc(v == null ? '' : v); }
  function $(id) { return document.getElementById(id); }
  function num(n) { return Number(n || 0).toLocaleString('en-US'); }
  function zones() { return (window.Office3D && window.Office3D.zones2) || []; }
  function zoneOf(id) {
    var z = zones();
    for (var i = 0; i < z.length; i++) if (z[i].id === id) return z[i];
    return null;
  }
  function todayISO() {
    var d = new Date(); d.setHours(0, 0, 0, 0);
    return d;
  }

  /* ---------- metrics ---------- */
  function metrics() {
    var tasks = S().tasks || [], people = S().people || [], projects = S().projects || [];
    var done = tasks.filter(function (t) { return t.status === 'done'; }).length;
    var t0 = todayISO();
    var overdue = tasks.filter(function (t) {
      return t.status !== 'done' && t.due && new Date(t.due) < t0;
    }).length;
    var open = tasks.length - done;
    return {
      tasks: tasks, people: people, projects: projects,
      done: done, open: open, overdue: overdue,
      productivity: tasks.length ? Math.round((done / tasks.length) * 100) : 0
    };
  }

  /* ---------- HQ strip ---------- */
  function renderStrip() {
    var host = $('hqKpis');
    if (!host) return;
    var m = metrics();
    var cards = [
      ['' + m.people.length, 'EMPLOYEES', 'موظفين في الهيكل'],
      ['' + m.projects.length, 'PROJECTS', 'مشاريع مسجلة'],
      [m.productivity + '%', 'PRODUCTIVITY', m.done + ' مهمة مكتملة'],
      ['' + m.open, 'OPEN TASKS', m.overdue + ' متأخرة']
    ];
    host.innerHTML = cards.map(function (c) {
      return '<div class="hq-kpi"><b>' + esc(c[0]) + '</b><span>' + c[1] + '</span><small>' + esc(c[2]) + '</small></div>';
    }).join('');
  }

  /* ---------- zone quick nav ---------- */
  function renderZoneNav() {
    var host = $('hqZoneNav');
    if (!host || host.childElementCount) return;
    host.innerHTML = zones().map(function (z) {
      return '<button type="button" class="hq-zone-chip" data-zone="' + z.id + '"><i>' + z.no + '</i>' +
        esc(z.ar) + ' <em>' + esc(z.en) + '</em></button>';
    }).join('');
  }

  /* ---------- zone panel ---------- */
  function zonePanel(id) {
    var z = zoneOf(id);
    if (!z || !window.OfficePanels) return;
    var tasks = S().tasks || [];
    var people = (S().people || []).filter(function (p) { return z.depts.indexOf(p.dept) !== -1; });
    var openTasks = tasks.filter(function (t) { return z.depts.indexOf(t.dept) !== -1 && t.status !== 'done'; });
    var projs = {};
    openTasks.forEach(function (t) { if (t.project) projs[t.project] = 1; });
    var html = '';
    html += '<div class="hq-zone-head"><div class="hq-zone-no">' + z.no + '</div>' +
      '<div><h3>' + esc(z.ar) + '</h3><small>' + esc(z.en) + '</small></div></div>';
    html += '<div class="hq-mini">' +
      '<div><b>' + z.depts.length + '</b><span>أقسام / DEPTS</span></div>' +
      '<div><b>' + people.length + '</b><span>فريق / PEOPLE</span></div>' +
      '<div><b>' + openTasks.length + '</b><span>مهام مفتوحة</span></div></div>';

    if (z.depts.length) {
      html += '<div class="d-section"><h4>الأقسام / Departments</h4><div class="hq-list">';
      z.depts.forEach(function (did) {
        var d = C.dept(did);
        if (!d) return;
        var cnt = tasks.filter(function (t) { return t.dept === did && t.status !== 'done'; }).length;
        html += '<div class="hq-row" data-kind="dept" data-id="' + did + '">' +
          '<span class="hq-dot" style="background:' + esc(d.color) + '"></span><b>' + esc(d.name) + '</b>' +
          '<small>' + cnt + ' مهمة مفتوحة</small></div>';
      });
      html += '</div></div>';
    }
    if (people.length) {
      html += '<div class="d-section"><h4>الفريق / Team</h4><div class="hq-list">';
      people.forEach(function (p) {
        var mine = tasks.filter(function (t) { return t.owner === p.id && t.status !== 'done'; }).length;
        html += '<div class="hq-row" data-person="' + p.id + '">' +
          '<span class="hq-dot" style="background:' + esc(C.deptColor(p.dept)) + '"></span><b>' + esc(p.name) + '</b>' +
          '<small>' + mine + ' مهمة</small></div>';
      });
      html += '</div></div>';
    }
    if (openTasks.length) {
      html += '<div class="d-section"><h4>مهام مفتوحة / Open tasks</h4><div class="hq-list">';
      openTasks.slice(0, 8).forEach(function (t) {
        var st = (C.STATUS[t.status] || {});
        html += '<div class="hq-row" data-open-task="' + t.id + '">' +
          '<span class="hq-dot" style="background:' + esc(st.color || '#00D5FF') + '"></span><b>' + esc(t.title) + '</b>' +
          '<small>' + esc(st.ar || '') + '</small></div>';
      });
      html += '</div></div>';
    }
    html += '<div class="d-actions">' +
      '<button class="btn btn-primary" data-hq-fp="' + z.id + '">تجول في المنطقة / Walk here</button> ' +
      '<button class="btn" onclick="window.OfficeUI.go(\'tasks\')">كل المهام / All tasks</button></div>';
    window.OfficePanels.openDrawer(html);
  }

  /* ---------- analytics ---------- */
  function renderAnalytics() {
    var host = $('hqAnalytics');
    if (!host) return;
    var m = metrics();
    var byStatus = {};
    m.tasks.forEach(function (t) { byStatus[t.status] = (byStatus[t.status] || 0) + 1; });
    var order = ['new', 'doing', 'review', 'done'];
    var statusBars = order.map(function (k) {
      var st = C.STATUS[k] || { ar: k, color: '#00D5FF' };
      var n = byStatus[k] || 0;
      var pct = m.tasks.length ? Math.round(n / m.tasks.length * 100) : 0;
      return '<div class="an-bar"><span>' + esc(st.ar) + '</span>' +
        '<div class="an-track"><i style="width:' + pct + '%;background:' + esc(st.color) + '"></i></div>' +
        '<b>' + n + '</b></div>';
    }).join('');

    var deptRows = (S().departments || []).map(function (d) {
      var all = m.tasks.filter(function (t) { return t.dept === d.id; });
      var done = all.filter(function (t) { return t.status === 'done'; }).length;
      var late = all.filter(function (t) { return t.status !== 'done' && t.due && new Date(t.due) < todayISO(); }).length;
      var ppl = m.people.filter(function (p) { return p.dept === d.id; }).length;
      return { d: d, all: all.length, done: done, late: late, ppl: ppl };
    }).sort(function (a, b) { return b.all - a.all; });

    var deptTable = deptRows.map(function (r) {
      var pct = r.all ? Math.round(r.done / r.all * 100) : 0;
      var cls = r.late ? 'bad' : (pct >= 60 ? 'ok' : 'warn');
      return '<tr><td><b>' + esc(r.d.name) + '</b></td><td>' + r.ppl + '</td><td>' + r.all + '</td>' +
        '<td>' + r.done + '</td><td><span class="an-pill ' + cls + '">' + pct + '%</span></td><td>' + r.late + '</td></tr>';
    }).join('');

    var projBars = (m.projects || []).map(function (p) {
      var list = m.tasks.filter(function (t) { return t.project === p.id; });
      var done = list.filter(function (t) { return t.status === 'done'; }).length;
      var pct = list.length ? Math.round(done / list.length * 100) : 0;
      return '<div class="an-bar"><span>' + esc(p.name) + '</span>' +
        '<div class="an-track"><i style="width:' + pct + '%"></i></div><b>' + pct + '%</b></div>';
    }).join('');

    var load = m.people.map(function (p) {
      var open = m.tasks.filter(function (t) { return t.owner === p.id && t.status !== 'done'; }).length;
      return { p: p, open: open };
    }).sort(function (a, b) { return b.open - a.open; }).slice(0, 8);

    var loadBars = load.map(function (r) {
      var pct = load[0].open ? Math.round(r.open / load[0].open * 100) : 0;
      return '<div class="an-bar"><span>' + esc(r.p.name) + '</span>' +
        '<div class="an-track"><i style="width:' + pct + '%"></i></div><b>' + r.open + '</b></div>';
    }).join('');

    host.innerHTML =
      '<div class="hq-strip"><div class="hq-hero">' +
      '<span class="hq-eyebrow">ZAYRO HQ · ANALYTICS &amp; REPORTS</span>' +
      '<h2>التحليلات والتقارير <em>/ Analytics</em></h2>' +
      '<p>أرقام محسوبة من بيانات المكتب نفسها: ' + num(m.tasks.length) + ' مهمة · ' +
      num(m.people.length) + ' عضو · ' + num(m.projects.length) + ' مشروع.</p></div>' +
      '<div class="hq-kpis">' +
      '<div class="hq-kpi"><b>' + m.productivity + '%</b><span>PRODUCTIVITY</span><small>نسبة الإنجاز</small></div>' +
      '<div class="hq-kpi"><b>' + m.open + '</b><span>OPEN</span><small>مهام مفتوحة</small></div>' +
      '<div class="hq-kpi"><b>' + m.overdue + '</b><span>OVERDUE</span><small>متأخرة</small></div>' +
      '<div class="hq-kpi"><b>' + m.done + '</b><span>DONE</span><small>مكتملة</small></div>' +
      '</div></div>' +
      '<div class="an-grid">' +
      '<section class="an-card"><h3>حالة المهام <em>/ Task status</em></h3><p>توزيع كل المهام على المراحل الأربع.</p><div class="an-bars">' + statusBars + '</div></section>' +
      '<section class="an-card"><h3>تقدّم المشاريع <em>/ Projects</em></h3><p>نسبة المهام المكتملة لكل مشروع.</p><div class="an-bars">' + (projBars || '<p class="an-note">مفيش مشاريع مسجلة.</p>') + '</div></section>' +
      '<section class="an-card"><h3>حمل العمل <em>/ Workload</em></h3><p>أعلى 8 أعضاء بالمهام المفتوحة.</p><div class="an-bars">' + (loadBars || '<p class="an-note">مفيش بيانات.</p>') + '</div></section>' +
      '</div>' +
      '<section class="an-card" style="margin-top:12px"><h3>الأقسام <em>/ Departments</em></h3>' +
      '<p>الأقسام مرتبة بعدد المهام، مع نسبة الإنجاز والمتأخر.</p>' +
      '<div style="overflow:auto"><table class="an-table"><thead><tr><th>القسم</th><th>أعضاء</th><th>مهام</th><th>مكتملة</th><th>إنجاز</th><th>متأخرة</th></tr></thead><tbody>' +
      deptTable + '</tbody></table></div></section>' +
      '<div class="an-note">المصدر: بيانات المكتب المشتركة (office-db). الأرقام بتتحدّث مع أي تعديل على المهام أو المشاريع.</div>';
  }

  /* ---------- first person + camera HUD ---------- */
  function setCamUI(mode) {
    var b = document.querySelectorAll('.hq-cam-hud button');
    for (var i = 0; i < b.length; i++) b[i].classList.toggle('on', b[i].getAttribute('data-hqm') === mode);
    var ui = $('hqFpUi');
    if (ui) ui.hidden = mode !== 'fp';
    document.body.classList.toggle('hq-fp', mode === 'fp');
    var hint = $('hudHint');
    if (hint) {
      hint.textContent = mode === 'fp'
        ? 'WASD / أسهم للحركة · Shift للجري · اسحب للبص · Esc للخروج'
        : 'اسحب للدوران · عجلة/إصبعين للتقريب · اضغط على شخص أو قسم';
    }
  }
  function enterFP(zoneId) {
    if (!window.Office3D || !window.Office3D.setMode) return;
    window.Office3D.setMode('fp', zoneId);
    setCamUI('fp');
  }
  function exitFP() {
    if (!window.Office3D || !window.Office3D.setMode) return;
    window.Office3D.setMode('iso');
    setCamUI('iso');
  }

  function wireJoystick() {
    var pad = $('hqJoy');
    if (!pad || pad.__wired) return;
    pad.__wired = true;
    var knob = pad.querySelector('i');
    var active = null;
    function set(x, y) {
      var r = pad.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dx = x - cx, dy = y - cy;
      var max = r.width / 2 - 14;
      var d = Math.hypot(dx, dy);
      if (d > max) { dx = dx / d * max; dy = dy / d * max; }
      if (knob) knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      if (window.Office3D && window.Office3D.fpMove) {
        window.Office3D.fpMove(dx / max, dy / max);
      }
    }
    function reset() {
      active = null;
      if (knob) knob.style.transform = 'translate(0,0)';
      if (window.Office3D && window.Office3D.fpMove) window.Office3D.fpMove(0, 0);
    }
    pad.addEventListener('pointerdown', function (e) {
      e.preventDefault(); active = e.pointerId;
      pad.setPointerCapture && pad.setPointerCapture(e.pointerId);
      set(e.clientX, e.clientY);
    });
    pad.addEventListener('pointermove', function (e) {
      if (active !== e.pointerId) return;
      e.preventDefault(); set(e.clientX, e.clientY);
    });
    pad.addEventListener('pointerup', function (e) { if (active === e.pointerId) reset(); });
    pad.addEventListener('pointercancel', reset);
  }

  function wire() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      var cam = t.closest && t.closest('.hq-cam-hud button');
      if (cam) {
        var mode = cam.getAttribute('data-hqm');
        if (mode === 'fp') enterFP();
        else if (mode === 'overview') { exitFP(); window.Office3D && window.Office3D.preset && window.Office3D.preset('overview'); }
        else if (mode === 'iso') { exitFP(); window.Office3D && window.Office3D.preset && window.Office3D.preset('top'); }
        return;
      }
      var chip = t.closest && t.closest('[data-zone]');
      if (chip) {
        var zid = chip.getAttribute('data-zone');
        document.querySelectorAll('.hq-zone-chip').forEach(function (c) { c.classList.toggle('on', c === chip); });
        zonePanel(zid);
        if (window.Office3D && window.Office3D.focusZone) window.Office3D.focusZone(zid);
        return;
      }
      var fpBtn = t.closest && t.closest('[data-hq-fp]');
      if (fpBtn) {
        if (window.OfficePanels) window.OfficePanels.closeDrawer();
        enterFP(fpBtn.getAttribute('data-hq-fp'));
        return;
      }
      var jump = t.closest && t.closest('[data-zone-jump]');
      if (jump) {
        var jz = jump.getAttribute('data-zone-jump');
        if (window.Office3D && window.Office3D.focusZone) window.Office3D.focusZone(jz);
        return;
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('hq-fp')) exitFP();
    });
  }

  /* ---------- view registration ---------- */
  function injectView() {
    var main = document.querySelector('.main');
    if (!main || $('view-analytics')) return;
    main.insertAdjacentHTML('afterbegin',
      '<section class="view" id="view-analytics"><div id="hqAnalytics"></div></section>');
    var tabs = $('tabs');
    if (tabs && !tabs.querySelector('[data-view="analytics"]')) {
      var b = document.createElement('button');
      b.className = 'tab';
      b.setAttribute('data-view', 'analytics');
      b.innerHTML = 'التحليلات <em>/ Analytics</em>';
      tabs.insertBefore(b, tabs.firstChild);
    }
    var mobile = $('mobileNav');
    if (mobile && !mobile.querySelector('[data-view="analytics"]')) {
      var m = document.createElement('button');
      m.setAttribute('data-view', 'analytics');
      m.textContent = 'التحليلات';
      mobile.insertBefore(m, mobile.firstChild);
    }
    if (window.OfficeUI && !window.OfficeUI.__hqWrapped) {
      var prev = window.OfficeUI.go;
      window.OfficeUI.go = function (view, opts) {
        if (view === 'analytics') {
          document.querySelectorAll('.view').forEach(function (el) { el.classList.remove('is-active'); });
          document.querySelectorAll('.tab, .mobilenav button').forEach(function (el) {
            el.classList.toggle('is-active', el.getAttribute('data-view') === view);
          });
          var target = $('view-analytics');
          if (target) target.classList.add('is-active');
          window.OfficeUI.view = view;
          renderAnalytics();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        prev.apply(this, arguments);
        if (view === 'office') { renderStrip(); renderZoneNav(); }
      };
      window.OfficeUI.__hqWrapped = true;
    }
  }

  function boot() {
    injectView();
    renderStrip();
    renderZoneNav();
    wireJoystick();
    wire();
    setCamUI('iso');
    var ra = window.OfficeRender && window.OfficeRender.renderAll;
    if (ra && !window.OfficeRender.__hqWrapped) {
      window.OfficeRender.renderAll = function () {
        var r = ra.apply(this, arguments);
        renderStrip();
        if (window.OfficeUI && window.OfficeUI.view === 'analytics') renderAnalytics();
        return r;
      };
      window.OfficeRender.__hqWrapped = true;
    }
    setInterval(function () {
      renderStrip();
      if (window.OfficeUI && window.OfficeUI.view === 'analytics') renderAnalytics();
    }, 6000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.OfficeHQ = { zones: zones, metrics: metrics, renderAnalytics: renderAnalytics, enterFP: enterFP, exitFP: exitFP };
})();
