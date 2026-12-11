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
  /* أي قسم/شخص/مشروع/مهمة جديدة في البيانات الأساسية بتتضاف للنسخة المحفوظة من غير ما نمسح تعديلات المستخدم */
  function seedMerge(s) {
    ['departments', 'people', 'projects', 'tasks'].forEach(function (k) { if (!s[k]) s[k] = []; });
    /* people: one entry per name — a renamed seed id maps onto the existing person */
    var byName = {}, remap = {};
    s.people = s.people.filter(function (p) {
      var key = (p && p.name ? p.name : '').trim();
      if (key && byName[key]) { remap[p.id] = byName[key]; return false; }
      if (key) byName[key] = p.id;
      return true;
    });
    ['departments', 'projects'].forEach(function (key) {
      var have = {};
      s[key].forEach(function (x) { if (x && x.id) have[x.id] = 1; });
      (SEED[key] || []).forEach(function (x) {
        if (!x || !x.id) return;
        if (!have[x.id]) { s[key].push(JSON.parse(JSON.stringify(x))); return; }
        if (key === 'departments') {
          var ex = s[key].filter(function (y) { return y.id === x.id; })[0];
          if (ex) { if (x.name) ex.name = x.name; if (x.nameEn) ex.nameEn = x.nameEn; if (x.color) ex.color = x.color; }
        }
      });
    });
    (SEED.people || []).forEach(function (p) {
      var name = (p.name || '').trim();
      if (byName[name]) {
        /* المسميات والقسم واللون من البيانات الأساسية (قرارات الإدارة) — الباقي بيفضل زي ما المستخدم سابه */
        var ex = s.people.filter(function (x) { return x.id === byName[name]; })[0];
        if (ex) { if (p.title) ex.title = p.title; if (p.dept) ex.dept = p.dept; if (p.color) ex.color = p.color; }
        remap[p.id] = byName[name];
        return;
      }
      if (s.people.some(function (x) { return x.id === p.id; })) { byName[name] = p.id; return; }
      s.people.push(JSON.parse(JSON.stringify(p)));
      byName[name] = p.id;
    });
    var haveT = {};
    s.tasks.forEach(function (t) { if (t && t.id) haveT[t.id] = 1; });
    (SEED.tasks || []).forEach(function (t) {
      if (!t || !t.id || haveT[t.id]) return;
      var nt = JSON.parse(JSON.stringify(t));
      if (remap[nt.owner]) nt.owner = remap[nt.owner];
      s.tasks.push(nt);
    });
    s.tasks.forEach(function (t) { if (t && remap[t.owner]) t.owner = remap[t.owner]; });
    return s;
  }

  function loadState() {
    var raw = null;
    try { raw = localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.departments && parsed.people) return migrate(seedMerge(parsed));
      } catch (e) { /* fall through to seed */ }
    }
    return migrate(clone(SEED));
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
      normalizeTasks();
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
    if (window.OfficeStore) OfficeStore.log(text);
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

  /* ---------------- SLA / دورة المراجعة ---------------- */
  var SLA_HOURS = 24;
  var SLA_MS = SLA_HOURS * 3600 * 1000;

  function stampStatus(task, to) {
    if (!task) return;
    var now = new Date().toISOString();
    if (to === 'review') task.reviewSince = now;
    else if (task.reviewSince) task.reviewSince = null;
    if (to === 'done') task.doneAt = now;
  }

  function lastReviewAt(task) {
    var h = task.history || [], i;
    for (i = h.length - 1; i >= 0; i--) {
      if (h[i] && String(h[i].what || '').indexOf('بانتظار المراجعة') > -1) return h[i].at;
    }
    if (h.length) return h[h.length - 1].at;
    return task.createdAt || new Date().toISOString();
  }

  function normalizeTasks() {
    var changed = false;
    state.tasks.forEach(function (t) {
      if (t.status === 'review' && !t.reviewSince) { t.reviewSince = lastReviewAt(t); changed = true; }
      if (t.status !== 'review' && t.reviewSince) { t.reviewSince = null; changed = true; }
      if (t.status === 'done' && !t.doneAt) { t.doneAt = lastReviewAt(t); changed = true; }
    });
    return changed;
  }

  var _slaAt = 0, _slaBusy = false;
  /* قرار الـ24 ساعة بقى في الملف المشترك على توقيت السيرفر (OfficeDB.sla).
     هنا بنستدعيها بس: مفيش حساب محلي، ومفيش قرار من ساعة الجهاز، والقرار ليه id ثابت
     فلو أكتر من متصفح نادى في نفس اللحظة، أول واحد بيكتب والباقي بيلاقيه موجود. */
  function sla() {
    if (!(window.OfficeDB && typeof OfficeDB.sla === 'function')) return [];
    var tok = (typeof OfficeDB.token === 'function') ? OfficeDB.token() : null;
    if (!tok) return [];                       /* مش كاتب → مفيش قرار */
    var now = Date.now();
    if (_slaBusy || (now - _slaAt) < 10 * 60 * 1000) return [];   /* مرة كل 10 دقايق بالكتير */
    _slaBusy = true; _slaAt = now;
    OfficeDB.sla().then(function (res) {
      var d = (typeof OfficeDB.data === 'function') ? OfficeDB.data() : null;
      if (d && Array.isArray(d.tasks)) { state.tasks = d.tasks; normalizeTasks(); }
      if (window.OfficeRender) window.OfficeRender.renderAll();
      return res;
    }).catch(function () {
      /* فشل الشبكة أو التوكن: بنسيب المحاولة للفة الجاية، ومفيش قرار محلي بديل */
    }).then(function () { _slaBusy = false; });
    return [];
  }

  /* وقت الملف نفسه (هيدر Date من GitHub) بدل ساعة الجهاز — العرض والتصفية على نفس المرجع */
  function fileNow() {
    try {
      if (window.OfficeDB && typeof OfficeDB.serverTime === 'function') {
        var t = OfficeDB.serverTime();
        if (t) return t;
      }
    } catch (e) {}
    return Date.now();
  }
  function slaStats() {
    var now = fileNow(), week = 7 * 86400000, spans = [], over = 0;
    state.tasks.forEach(function (t) {
      if (t.status === 'done' && t.doneAt && t.createdAt) {
        var at = Date.parse(t.doneAt), c = Date.parse(t.createdAt);
        if (isFinite(at) && isFinite(c) && now - at <= week && at >= c) spans.push(at - c);
      }
      if (t.status === 'review' && t.reviewSince) {
        var s = Date.parse(t.reviewSince);
        if (isFinite(s) && now - s > SLA_MS) over++;
      }
    });
    var avg = spans.length ? Math.round(spans.reduce(function (a, b) { return a + b; }, 0) / spans.length / 3600000) : 0;
    return { avgHours: avg, done7: spans.length, over24: over, decisions: (state.mgmtDecisions || []).slice(-8) };
  }

  function hopsOf(task) {
    return (task.history || []).filter(function (h) { return h && h.from && h.to && h.from !== h.to; }).length;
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
    stampStatus: stampStatus, sla: sla, slaStats: slaStats, normalizeTasks: normalizeTasks, hopsOf: hopsOf, SLA_HOURS: SLA_HOURS,
    render: function () { if (window.OfficeHooks && window.OfficeHooks.afterSave) window.OfficeHooks.afterSave(); }
  };

})();
