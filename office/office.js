/* ZAYRO CLIPS — Virtual Office · app
   كل البيانات محلية (localStorage) — مفيش أي إرسال خارجي. */
(function () {
  'use strict';

  var SEED = window.OFFICE_SEED;
  var STORE_KEY = 'zayro.office.v1';
  var state = null;
  var ui = { view: 'office', mode: '3d', role: 'owner', ready: false };

  /* ---------------- helpers ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid(prefix) { return (prefix || 'x') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDate(iso) {
    if (!iso) return '—';
    var parts = String(iso).slice(0, 10).split('-');
    if (parts.length !== 3) return iso;
    return parts[2] + '/' + parts[1] + '/' + parts[0];
  }
  function fmtTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var h = d.getHours(), m = d.getMinutes();
    var ap = h < 12 ? 'ص' : 'م';
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + pad(m) + ' ' + ap;
  }
  function fmtDateTime(iso) {
    if (!iso) return '—';
    var s = String(iso);
    var d = new Date(s);
    if (isNaN(d)) return s;
    if (s.length <= 10) return fmtDate(s);
    return fmtDate(s) + ' · ' + fmtTime(s);
  }
  function daysDiff(iso) {
    if (!iso) return null;
    var a = new Date(String(iso).slice(0, 10) + 'T00:00:00');
    var b = new Date(todayISO() + 'T00:00:00');
    return Math.round((a - b) / 86400000);
  }
  function initials(name) {
    var n = String(name || '').trim();
    if (!n) return '?';
    var parts = n.split(/\s+/);
    return parts.length > 1 ? (parts[0][0] + parts[1][0]) : n.slice(0, 2);
  }

  var STATUS = {
    new:    { ar: 'جديدة',          en: 'New',      color: '#68e4ed', next: 'doing' },
    doing:  { ar: 'قيد التنفيذ',    en: 'In progress', color: '#ffd166', next: 'review' },
    review: { ar: 'بانتظار المراجعة', en: 'In review', color: '#ff4d9d', next: 'done' },
    done:   { ar: 'مكتملة',         en: 'Done',     color: '#7ee787', next: null }
  };
  var STATUS_ORDER = ['new', 'doing', 'review', 'done'];
  var AVAIL = {
    available: { ar: 'متاح', en: 'Available', color: '#7ee787' },
    busy: { ar: 'مشغول', en: 'Busy', color: '#ffd166' },
    away: { ar: 'بعيد', en: 'Away', color: '#7d7689' }
  };
  var TYPE_LABEL = {
    owner: { ar: 'أنت — المالك', cls: 'chip-owner' },
    real: { ar: 'حساب حقيقي', cls: 'chip-real' },
    virtual: { ar: 'شخصية افتراضية', cls: 'chip-virtual' },
    ai: { ar: 'مساعد AI', cls: 'chip-ai' }
  };

  /* ---------------- store ---------------- */
  function loadState() {
    var raw = null;
    try { raw = localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.departments && parsed.people) return migrate(parsed);
      } catch (e) { /* fall through to seed */ }
    }
    return clone(SEED);
  }
  function migrate(s) {
    if (!s.meta) s.meta = clone(SEED.meta);
    if (!s.settings) s.settings = clone(SEED.settings);
    if (!s.projects) s.projects = clone(SEED.projects);
    if (!s.tasks) s.tasks = [];
    if (!s.leads) s.leads = [];
    if (!s.meetings) s.meetings = [];
    if (!s.activity) s.activity = [];
    s.tasks.forEach(function (t) {
      if (!t.history) t.history = [];
      if (!STATUS[t.status]) t.status = 'new';
    });
    return s;
  }
  var saveTimer = null;
  function save(immediate) {
    function doSave() {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(state));
        setSaveState('اتحفظ ✓ ' + pad(new Date().getHours()) + ':' + pad(new Date().getMinutes()));
      } catch (e) {
        setSaveState('مشكلة في الحفظ');
        toast('مقدرتش أحفظ على الجهاز ده: ' + e.message);
      }
      if (window.OfficeHooks && window.OfficeHooks.afterSave) window.OfficeHooks.afterSave();
    }
    if (saveTimer) clearTimeout(saveTimer);
    if (immediate) { doSave(); return; }
    setSaveState('بيسجل…');
    saveTimer = setTimeout(doSave, 220);
  }
  function setSaveState(txt) { var el = $('#saveState'); if (el) el.textContent = txt; }
  function log(text) {
    state.activity.unshift({ at: new Date().toISOString(), text: text });
    state.activity = state.activity.slice(0, 200);
  }

  /* ---------------- lookups ---------------- */
  function dept(id) { return state.departments.filter(function (d) { return d.id === id; })[0] || null; }
  function person(id) { return state.people.filter(function (p) { return p.id === id; })[0] || null; }
  function project(id) { return state.projects.filter(function (p) { return p.id === id; })[0] || null; }
  function task(id) { return state.tasks.filter(function (t) { return t.id === id; })[0] || null; }
  function deptColor(id) { var d = dept(id); return d ? d.color : '#68e4ed'; }
  function personName(id) { var p = person(id); return p ? p.name : '—'; }
  function projectName(id) { var p = project(id); return p ? p.name : '—'; }
  function deptName(id) { var d = dept(id); return d ? d.name : '—'; }
  function openTasksOf(pid) {
    return state.tasks.filter(function (t) { return t.owner === pid && t.status !== 'done'; });
  }
  function peopleOf(deptId) {
    return state.people.filter(function (p) { return p.dept === deptId; });
  }

  /* ---------------- role scope ---------------- */
  function visibleTasks() {
    var role = state.settings.role;
    if (role === 'team' && state.settings.teamMemberId) {
      var pid = state.settings.teamMemberId;
      var p = person(pid);
      var myDept = p ? p.dept : null;
      return state.tasks.filter(function (t) { return t.owner === pid || (myDept && t.dept === myDept); });
    }
    if (role === 'client') {
      var proj = state.settings.clientProjectId;
      return state.tasks.filter(function (t) { return t.project === proj; });
    }
    return state.tasks.slice();
  }
  function canEdit() { return state.settings.role === 'owner'; }

  /* ---------------- toast + modal ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }
  function openModal(title, bodyHTML, footHTML) {
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = bodyHTML;
    $('#modalFoot').innerHTML = footHTML || '';
    $('#modal').hidden = false;
    document.body.classList.add('locked');
    var first = $('#modalBody input, #modalBody select, #modalBody textarea');
    if (first) setTimeout(function () { first.focus(); }, 30);
  }
  function closeModal() {
    $('#modal').hidden = true;
    document.body.classList.remove('locked');
  }
  function confirmAction(msg, onYes) {
    openModal('تأكيد / Confirm',
      '<p style="font-size:13px;line-height:1.8;margin:0">' + esc(msg) + '</p>',
      '<button class="btn btn-danger" id="cfmYes">تأكيد / Yes</button><button class="btn btn-ghost" id="cfmNo">إلغاء / Cancel</button>');
    $('#cfmYes').onclick = function () { closeModal(); onYes(); };
    $('#cfmNo').onclick = closeModal;
  }

  /* ---------------- options helpers ---------------- */
  function deptOptions(selected) {
    return state.departments.map(function (d) {
      return '<option value="' + esc(d.id) + '"' + (d.id === selected ? ' selected' : '') + '>' + esc(d.name) + '</option>';
    }).join('');
  }
  function personOptions(selected, deptId) {
    var list = deptId ? state.people.filter(function (p) { return p.dept === deptId; }) : state.people;
    return '<option value="">— بدون —</option>' + list.map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (p.id === selected ? ' selected' : '') + '>' + esc(p.name) + ' — ' + esc(p.title) + '</option>';
    }).join('');
  }
  function projectOptions(selected) {
    return state.projects.map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (p.id === selected ? ' selected' : '') + '>' + esc(p.name) + '</option>';
    }).join('');
  }
  function statusOptions(selected) {
    return STATUS_ORDER.map(function (k) {
      return '<option value="' + k + '"' + (k === selected ? ' selected' : '') + '>' + STATUS[k].ar + ' / ' + STATUS[k].en + '</option>';
    }).join('');
  }

  /* expose core for tests + 3D layer */
  window.OfficeCore = {
    get state() { return state; },
    set state(v) { state = v; },
    save: save, load: loadState, uid: uid, clone: clone,
    STATUS: STATUS, STATUS_ORDER: STATUS_ORDER, AVAIL: AVAIL, TYPE_LABEL: TYPE_LABEL,
    dept: dept, person: person, project: project, task: task, deptColor: deptColor,
    deptName: deptName, personName: personName, projectName: projectName,
    openTasksOf: openTasksOf, peopleOf: peopleOf, visibleTasks: visibleTasks, canEdit: canEdit,
    toast: toast, openModal: openModal, closeModal: closeModal, confirmAction: confirmAction,
    deptOptions: deptOptions, personOptions: personOptions, projectOptions: projectOptions,
    statusOptions: statusOptions, todayISO: todayISO, daysDiff: daysDiff, fmtDate: fmtDate,
    fmtDateTime: fmtDateTime, fmtTime: fmtTime, esc: esc, initials: initials, log: log,
    ui: ui, setSaveState: setSaveState,
    render: function () { if (window.OfficeHooks && window.OfficeHooks.afterSave) window.OfficeHooks.afterSave(); }
  };

})();
