/* ZAYRO CLIPS — Virtual Office · boot, routing, events, data portability */
(function () {
  'use strict';
  var C = window.OfficeCore;
  function S() { return C.state; }
  function esc(s) { return C.esc(s); }

  var UI = window.OfficeUI = {
    view: 'office',
    mode: '3d',
    go: function (view, opts) {
      if (view === 'admin') view = 'doc-admin';
      UI.view = view;
      window.OfficeRender.renderTabs();
      if (view === 'office') { if (UI.mode === '3d') window.Office3D.show(); else window.Office2D.render(); }
      if (view === 'tasks') window.OfficeRender.renderKanban();
      if (view === 'today') window.OfficeRender.renderToday();
      if (view === 'team') window.OfficeRender.renderTeam();
      if (view === 'clients') window.OfficeRender.renderLeads();
      if (view === 'settings') window.OfficeRender.renderSettings();
      if (!opts || !opts.silent) syncHash(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    setMode: function (mode, silent) {
      UI.mode = mode;
      if (!silent) { S().settings.viewMode = mode; S().settings.viewModeW = window.innerWidth; }
      var stage = document.getElementById('stage');
      var plan = document.getElementById('plan2d');
      document.querySelectorAll('#viewToggle button').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-mode') === mode);
      });
      if (mode === '2d') {
        stage.hidden = true; plan.hidden = false;
        window.Office2D.render();
      } else {
        plan.hidden = true; stage.hidden = false;
        start3D();
      }
      if (!silent) C.save();
    }
  };

  /* ---------- hash routing (#doc-admin …) ---------- */
  var VIEWS = ['office', 'tasks', 'today', 'team', 'clients', 'settings', 'dashboard', 'approvals', 'finance', 'business', 'reports', 'doc-admin', 'doc-projects', 'doc-departments', 'doc-tasks', 'doc-roadmap', 'doc-permissions'];
  function syncHash(view) {
    var want = view === 'office' ? location.pathname + location.search : '#' + view;
    var cur = location.hash || '';
    if (cur.indexOf('s=') !== -1) return;
    if (view === 'office') { if (cur) { try { history.replaceState(null, '', want); } catch (e) {} } return; }
    if (cur !== '#' + view) { try { history.replaceState(null, '', '#' + view); } catch (e) { location.hash = view; } }
  }
  function viewFromHash() {
    var v = (location.hash || '').replace(/^#/, '').split('&')[0];
    if (!v || v.indexOf('s=') === 0) return null;
    return VIEWS.indexOf(v) > -1 ? v : null;
  }

  /* ---------- 3D start + fallback ---------- */
  var started3D = false, failed3D = false;
  function webglOK() {
    try {
      var cv = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (cv.getContext('webgl') || cv.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }
  function fallback3D() {
    failed3D = true;
    var fb = document.getElementById('stageFallback');
    var ld = document.getElementById('stageLoading');
    if (ld) ld.style.display = 'none';
    if (fb) fb.hidden = false;
    UI.setMode('2d', true);
  }
  function start3D() {
    if (started3D || failed3D) return;
    if (!webglOK()) { fallback3D(); return; }
    started3D = true;
    var guard = setTimeout(function () { if (!window.Office3D.ready) fallback3D(); }, 9000);
    window.Office3D.init().then(function () {
      clearTimeout(guard);
      window.Office3D.ready = true;
      if (window.OfficeLive && window.OfficeLive.replayLatest) { try { window.OfficeLive.replayLatest(); } catch (e) {} }
    }).catch(function () {
      clearTimeout(guard);
      fallback3D();
    });
  }

  /* ---------- state encoding for share link ---------- */
  function encodeState(obj) {
    var s = JSON.stringify(obj);
    var bytes = new TextEncoder().encode(s);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeState(str) {
    var b = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b.length % 4) b += '=';
    var bin = atob(b);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  function readHashState() {
    var h = location.hash || '';
    var m = h.match(/[#&]s=([^&]+)/);
    if (!m) return null;
    try {
      var data = decodeState(m[1]);
      if (data && data.departments && data.people) return data;
    } catch (e) { return null; }
    return null;
  }

  /* ---------- export / import ---------- */
  function exportJSON() {
    var blob = new Blob([JSON.stringify(S(), null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'zayro-office-' + C.todayISO() + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    C.toast('اتصدّر الملف');
  }
  function importJSON() {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'application/json,.json';
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var data = JSON.parse(fr.result);
          if (!data.departments || !data.people) throw new Error('ملف مش متوافق');
          C.state = data;
          C.save(true);
          window.OfficeRender.renderAll();
          if (UI.mode === '3d') window.Office3D.sync();
          C.toast('البيانات اتحمّلت');
        } catch (e) { C.toast('الملف مش صالح: ' + e.message); }
      };
      fr.readAsText(f);
    };
    inp.click();
  }
  function makeShareLink() {
    var url = location.origin + location.pathname + '#s=' + encodeState(S());
    var box = document.getElementById('shareBox');
    var inp = document.getElementById('shareInput');
    if (box && inp) { box.hidden = false; inp.value = url; inp.select(); }
    try { navigator.clipboard.writeText(url); C.toast('اللينك اتنسخ — افتحه على الموبايل'); }
    catch (e) { C.toast('اللينك جاهز — انسخه من الخانة'); }
  }

  /* ---------- settings actions (delegated) ---------- */
  function wireSettingsClicks(e) {
    var id = e.target.id;
    if (!id) return false;
    switch (id) {
      case 'saveBusiness':
        S().meta.company = (document.getElementById('setCompany').value || '').trim() || 'Zayro Clips';
        S().meta.tagline = (document.getElementById('setTagline').value || '').trim();
        S().meta.ownerName = (document.getElementById('setOwnerName').value || '').trim();
        OfficeStore.setSetting('company', S().meta.company, 'اتغيّر اسم النشاط لـ ' + S().meta.company, 'meta');
        OfficeStore.setSetting('tagline', S().meta.tagline, '', 'meta');
        OfficeStore.setSetting('ownerName', S().meta.ownerName, '', 'meta');
        window.OfficeRender.renderAll();
        if (window.Office3D && UI.mode === '3d') { try { window.Office3D.sync(); } catch (err) {} }
        C.toast('اتحفظ: الاسم بقى «' + S().meta.company + '» — شوفه فوق في الهيدر'); break;
      case 'addPerson2': window.OfficeForms.person(); break;
      case 'addDept2': window.OfficeForms.dept(); break;
      case 'addProject2': window.OfficeForms.project(); break;
      case 'exportBtn': exportJSON(); break;
      case 'importBtn': importJSON(); break;
      case 'shareBtn': makeShareLink(); break;
      case 'copyShare': makeShareLink(); break;
      case 'delSample':
        C.confirmAction('هتمسح كل المهام والعملاء والاجتماعات المعلّمة «تجريبي». الأعضاء والأقسام مش هيتأثروا.', function () {
          S().tasks = S().tasks.filter(function (t) { return !t.sample; });
          S().leads = S().leads.filter(function (l) { return !l.sample; });
          S().meetings = S().meetings.filter(function (m) { return !m.sample; });
          OfficeStore.log('اتمسحت البيانات التجريبية'); C.save(true); window.OfficeRender.renderAll();
          if (UI.mode === '3d') window.Office3D.sync();
          C.toast('البيانات التجريبية اتمسحت');
        });
        break;
      case 'resetAll':
        C.confirmAction('هترجع البيانات الأصلية وتفقد كل التعديلات اللي عملتها على الجهاز ده.', function () {
          try { localStorage.removeItem('zayro.office.v1'); } catch (err) {}
          C.state = C.clone(window.OFFICE_SEED);
          C.save(true); window.OfficeRender.renderAll();
          if (UI.mode === '3d') window.Office3D.sync();
          C.toast('رجعنا للبيانات الأصلية');
        });
        break;
      default: return false;
    }
    return true;
  }

  /* ---------- global event delegation ---------- */
  function wireEvents() {
    document.addEventListener('click', function (e) {
      var t = e.target;

      var camBtn = t.closest('[data-cam]');
      if (camBtn) {
        var camName = camBtn.getAttribute('data-cam');
        if (window.Office3D && window.Office3D.preset) window.Office3D.preset(camName);
        document.querySelectorAll('.hud-views button').forEach(function (b) {
          b.classList.toggle('is-on', b.getAttribute('data-cam') === camName);
        });
        return;
      }

      var doc = t.closest('[data-doc]');
      if (doc) { e.preventDefault(); UI.go(doc.getAttribute('data-doc')); return; }

      var tab = t.closest('.tab, .mobilenav button');
      if (tab) { UI.go(tab.getAttribute('data-view')); return; }

      var vt = t.closest('#viewToggle button');
      if (vt) { UI.setMode(vt.getAttribute('data-mode')); return; }

      var personEl = t.closest('[data-person]');
      if (personEl) { window.OfficePanels.person(personEl.getAttribute('data-person')); return; }

      var kindEl = t.closest('[data-kind]');
      if (kindEl) {
        var k = kindEl.getAttribute('data-kind'), id = kindEl.getAttribute('data-id');
        if (k === 'dept') window.OfficePanels.dept(id);
        else if (k === 'reception') window.OfficePanels.reception();
        else if (k === 'meeting') window.OfficePanels.meeting();
        else if (k === 'board') window.OfficePanels.board();
        return;
      }

      var openTask = t.closest('[data-open-task], [data-task]');
      if (openTask) { window.OfficePanels.task(openTask.getAttribute('data-open-task') || openTask.getAttribute('data-task')); return; }

      var adv = t.closest('[data-advance]');
      if (adv) {
        var task = C.task(adv.getAttribute('data-advance'));
        if (task) {
          var next = C.STATUS[task.status].next;
          if (next) {
            var from = task.status;
            task.status = next;
            C.stampStatus(task, next);
            task.history.push({ at: new Date().toISOString(), from: task.dept, to: task.dept, by: task.owner, what: 'تغيّر الحالة: ' + C.STATUS[from].ar + ' ← ' + C.STATUS[next].ar, next: task.owner });
            OfficeStore.upsert('tasks', task, task.title + ': ' + C.STATUS[from].ar + ' ← ' + C.STATUS[next].ar);
            var op = C.person(task.owner);
            if (op) op.lastUpdate = task.title + ' — ' + C.STATUS[next].ar + ' (' + C.fmtDateTime(new Date().toISOString()) + ')';
            C.save(); C.toast('اتنقلت لـ ' + C.STATUS[next].ar);
          }
        }
        return;
      }

      var edP = t.closest('[data-edit-person]');
      if (edP) { window.OfficeForms.person(edP.getAttribute('data-edit-person')); return; }
      var dlP = t.closest('[data-del-person]');
      if (dlP) {
        var pid = dlP.getAttribute('data-del-person');
        var pp = C.person(pid);
        C.confirmAction('هتحذف ' + (pp ? pp.name : 'العضو') + ' من الفريق. مهامه هتفضل بدون مسؤول.', function () {
          S().people = S().people.filter(function (x) { return x.id !== pid; });
          S().tasks.forEach(function (x) { if (x.owner === pid) x.owner = ''; });
          C.save(true); window.OfficeRender.renderAll(); window.OfficePanels.closeDrawer();
          if (UI.mode === '3d') window.Office3D.sync();
          C.toast('العضو اتحذف');
        });
        return;
      }
      var edD = t.closest('[data-edit-dept]');
      if (edD) { window.OfficeForms.dept(edD.getAttribute('data-edit-dept')); return; }
      var dlD = t.closest('[data-del-dept]');
      if (dlD) {
        var did = dlD.getAttribute('data-del-dept');
        C.confirmAction('هتحذف القسم ' + C.deptName(did) + '. الأعضاء والمهام هيفضلوا بدون قسم.', function () {
          S().departments = S().departments.filter(function (x) { return x.id !== did; });
          S().people.forEach(function (x) { if (x.dept === did) x.dept = ''; });
          S().tasks.forEach(function (x) { if (x.dept === did) x.dept = ''; });
          C.save(true); window.OfficeRender.renderAll(); window.OfficePanels.closeDrawer();
          if (UI.mode === '3d') window.Office3D.sync();
          C.toast('القسم اتحذف');
        });
        return;
      }
      var dlPr = t.closest('[data-del-project]');
      if (dlPr) {
        var prid = dlPr.getAttribute('data-del-project');
        C.confirmAction('هتحذف المشروع ' + C.projectName(prid) + '؟', function () {
          S().projects = S().projects.filter(function (x) { return x.id !== prid; });
          C.save(true); window.OfficeRender.renderAll();
          C.toast('المشروع اتحذف');
        });
        return;
      }
      var edT = t.closest('[data-edit-task]');
      if (edT) { window.OfficeForms.task(edT.getAttribute('data-edit-task')); return; }
      var dlT = t.closest('[data-del-task]');
      if (dlT) {
        var tid = dlT.getAttribute('data-del-task');
        C.confirmAction('هتحذف المهمة دي نهائي؟', function () {
          S().tasks = S().tasks.filter(function (x) { return x.id !== tid; });
          C.save(true); window.OfficeRender.renderAll(); window.OfficePanels.closeDrawer();
          if (UI.mode === '3d') window.Office3D.sync();
          C.toast('المهمة اتحذفت');
        });
        return;
      }
      var ntP = t.closest('[data-new-task-for]');
      if (ntP) { window.OfficeForms.task(null, { owner: ntP.getAttribute('data-new-task-for') }); return; }
      var ntD = t.closest('[data-new-task-dept]');
      if (ntD) { window.OfficeForms.task(null, { dept: ntD.getAttribute('data-new-task-dept') }); return; }
      var edL = t.closest('[data-edit-lead]');
      if (edL) { window.OfficeForms.lead(edL.getAttribute('data-edit-lead')); return; }

      if (t.closest('#addTaskBtn')) { window.OfficeForms.task(); return; }
      if (t.closest('#addPersonBtn')) { window.OfficeForms.person(); return; }
      if (t.closest('#addLeadBtn')) { window.OfficeForms.lead(); return; }
      if (t.closest('#drawerClose') || t.id === 'scrim') { window.OfficePanels.closeDrawer(); return; }
      if (t.closest('#modalClose')) { C.closeModal(); return; }
      if (t.closest('#zoomIn')) { window.Office3D.zoom(-3); return; }
      if (t.closest('#zoomOut')) { window.Office3D.zoom(3); return; }
      if (t.closest('#resetCam')) { window.Office3D.reset(); return; }
      if (t.closest('#fallback2d')) { UI.setMode('2d'); return; }
      if (wireSettingsClicks(e)) return;
    });

    document.addEventListener('change', function (e) {
      var t = e.target;
      if (t.id === 'taskFilterProject' || t.id === 'taskFilterDept' || t.id === 'taskFilterOwner') { window.OfficeRender.renderKanban(); return; }
      if (t.id === 'toggleLeads') { S().settings.showLeads = t.checked; OfficeStore.setPrefs({ showLeads: t.checked }); C.save(); window.OfficeRender.renderAll(); return; }
      if (t.id === 'permRole') { S().settings.role = t.value; OfficeStore.setPrefs({ role: t.value }); C.save(true); window.OfficeRender.renderAll(); return; }
      if (t.id === 'roleSelect') {
        var v = t.value;
        if (v.indexOf('member:') === 0) { S().settings.role = 'team'; S().settings.teamMemberId = v.slice(7); }
        else if (v.indexOf('proj:') === 0) { S().settings.role = 'client'; S().settings.clientProjectId = v.slice(5); }
        else { S().settings.role = v; }
        C.save(true); window.OfficeRender.renderAll();
        C.toast('وضع العرض: ' + (S().settings.role === 'owner' ? 'مالك' : S().settings.role === 'team' ? 'فريق' : 'عميل'));
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { window.OfficePanels.closeDrawer(); C.closeModal(); }
    });
  }

  /* ---------- filters fill ---------- */
  function fillFilters() {
    var pj = document.getElementById('taskFilterProject');
    var dp = document.getElementById('taskFilterDept');
    var ow = document.getElementById('taskFilterOwner');
    if (pj) pj.innerHTML = '<option value="">كل المشاريع</option>' + S().projects.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>'; }).join('');
    if (dp) dp.innerHTML = '<option value="">كل الأقسام</option>' + S().departments.map(function (d) { return '<option value="' + esc(d.id) + '">' + esc(d.name) + '</option>'; }).join('');
    if (ow) ow.innerHTML = '<option value="">كل المسؤولين</option>' + S().people.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>'; }).join('');
  }

  /* ---------- init ---------- */
  function boot() {
    var incoming = readHashState();
    C.state = incoming || C.load();
    if (incoming) {
      try { localStorage.setItem('zayro.office.v1', JSON.stringify(incoming)); } catch (e) {}
      try { history.replaceState(null, '', location.pathname); } catch (e) {}
    }
    var st = C.state.settings;
    UI.view = 'office';
    var narrow = false;
    try { narrow = window.matchMedia('(max-width: 760px)').matches; } catch (e) {}
    var chosenMode = null;
    try {
      var rawState = localStorage.getItem('zayro.office.v1');
      if (rawState) { var parsedState = JSON.parse(rawState); chosenMode = parsedState && parsedState.settings ? parsedState.settings.viewMode : null; }
    } catch (e) {}
    if (chosenMode !== '2d' && chosenMode !== '3d') chosenMode = st.viewMode === '2d' ? '2d' : '3d';
    var chosenW = null;
    try {
      var rawW = localStorage.getItem('zayro.office.v1');
      if (rawW) { var parsedW = JSON.parse(rawW); chosenW = parsedW && parsedW.settings ? parsedW.settings.viewModeW : null; }
    } catch (e) {}
    if (typeof chosenW === 'number' && (chosenMode === '2d' || chosenMode === '3d')) {
      chosenMode = ((chosenW <= 760) === narrow) ? chosenMode : (narrow ? '2d' : '3d');
    } else {
      chosenMode = narrow ? '2d' : '3d';
    }
    UI.mode = chosenMode;

    window.OfficeHooks = {
      afterSave: function () {
        window.OfficeRender.renderAll();
        if (UI.mode === '3d' && window.Office3D.ready) window.Office3D.sync();
        if (UI.mode === '2d') window.Office2D.render();
      }
    };

    fillFilters();
    window.OfficeRender.renderAll();
    UI.setMode(UI.mode, true);
    if (UI.mode === '3d') start3D(); else window.Office2D.render();
    wireEvents();
    var initial = viewFromHash();
    if (initial && initial !== 'office') UI.go(initial, { silent: true });
    window.addEventListener('hashchange', function () {
      var v = viewFromHash();
      if (v && v !== UI.view) UI.go(v, { silent: true });
    });
    C.setSaveState('الحفظ تلقائي');

    /* self-check hooks for automated testing */
    window.OfficeApp = {
      get state() { return C.state; },
      addPerson: function (o) {
        var p = { id: C.uid('p'), name: o.name, title: o.title || 'عضو', dept: o.dept || S().departments[0].id, type: o.type || 'virtual', availability: 'available', resp: o.resp || [], delivers: { what: '', to: '' }, sample: false, color: C.deptColor(o.dept || S().departments[0].id), lastUpdate: 'اتضاف ' + C.fmtDate(C.todayISO()) };
        S().people.push(p); OfficeStore.upsert('people', p, 'عضو جديد: ' + p.name);
        return p.id;
      },
      addTask: function (o) {
        var t = { id: C.uid('t'), title: o.title, project: o.project || S().projects[0].id, dept: o.dept || S().departments[0].id, owner: o.owner || '', due: o.due || C.todayISO(), status: o.status || 'new', output: o.output || '', sample: false, createdAt: new Date().toISOString(), history: [] };
        S().tasks.push(t); OfficeStore.upsert('tasks', t, 'مهمة جديدة: ' + t.title);
        return t.id;
      },
      setStatus: function (id, st) {
        var t = C.task(id); if (!t) return false;
        var from = t.status; t.status = st;
        t.history.push({ at: new Date().toISOString(), from: t.dept, to: t.dept, by: t.owner, what: 'تغيّر الحالة: ' + C.STATUS[from].ar + ' ← ' + C.STATUS[st].ar, next: t.owner });
        C.save(true); return true;
      },
      getTask: function (id) { return C.task(id); },
      view: function (v) { UI.go(v); },
      mode: function (m) { UI.setMode(m); }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
