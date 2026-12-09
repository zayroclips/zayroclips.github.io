/* ZAYRO CLIPS — Virtual Office · render layer */
(function () {
  'use strict';
  var C = window.OfficeCore;

  function S() { return C.state; }
  function esc(s) { return C.esc(s); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  /* ---------- quick nav (office side) ---------- */
  function renderQuickNav() {
    var host = document.getElementById('quickNav');
    if (!host) return;
    var html = '';
    S().departments.forEach(function (d) {
      var n = C.peopleOf(d.id).length;
      var open = S().tasks.filter(function (t) { return t.dept === d.id && t.status !== 'done'; }).length;
      html += '<button class="qn-item" data-kind="dept" data-id="' + esc(d.id) + '">' +
        '<span class="qn-dot" style="background:' + esc(d.color) + '"></span>' +
        '<span>' + esc(d.name) + '</span>' +
        '<small>' + n + ' عضو · ' + open + ' مهمة</small></button>';
    });
    S().people.forEach(function (p) {
      html += '<button class="qn-item qn-person" data-person="' + esc(p.id) + '" data-kind="person" data-id="' + esc(p.id) + '">' +
        '<span class="qn-avatar" style="background:' + esc(C.deptColor(p.dept)) + '">' + esc(C.initials(p.name)) + '</span>' +
        '<span>' + esc(p.name) + '</span>' +
        '<small>' + esc(C.AVAIL[p.availability] ? C.AVAIL[p.availability].ar : '') + '</small></button>';
    });
    host.innerHTML = html;
  }

  function renderTodayMini() {
    var host = document.getElementById('todayMini');
    if (!host) return;
    var t = C.visibleTasks();
    var today = C.todayISO();
    var late = t.filter(function (x) { return x.status !== 'done' && x.due && x.due < today; }).length;
    var dueToday = t.filter(function (x) { return x.status !== 'done' && x.due === today; }).length;
    var review = t.filter(function (x) { return x.status === 'review'; }).length;
    var open = t.filter(function (x) { return x.status !== 'done'; }).length;
    host.innerHTML =
      row('متأخر / Overdue', late) + row('مطلوب اليوم / Due today', dueToday) +
      row('بانتظار المراجعة / In review', review) + row('شغال / Open', open);
    function row(label, n) {
      return '<div class="mini-row"><span>' + esc(label) + '</span><b>' + n + '</b></div>';
    }
  }

  /* ---------- kanban ---------- */
  function renderKanban() {
    var host = document.getElementById('kanban');
    if (!host) return;
    var fProj = (document.getElementById('taskFilterProject') || {}).value || '';
    var fDept = (document.getElementById('taskFilterDept') || {}).value || '';
    var fOwner = (document.getElementById('taskFilterOwner') || {}).value || '';
    var tasks = C.visibleTasks().filter(function (t) {
      if (fProj && t.project !== fProj) return false;
      if (fDept && t.dept !== fDept) return false;
      if (fOwner && t.owner !== fOwner) return false;
      return true;
    });
    host.innerHTML = C.STATUS_ORDER.map(function (st) {
      var list = tasks.filter(function (t) { return t.status === st; });
      var cards = list.map(function (t) {
        var p = C.person(t.owner);
        var d = C.dept(t.dept);
        var dd = C.daysDiff(t.due);
        var dueTxt = t.due ? ('مستحق ' + C.fmtDate(t.due)) : 'بدون موعد';
        var dueCls = (dd !== null && dd < 0 && t.status !== 'done') ? 'style="color:#ff9bc4"' : '';
        return '<div class="kcard" style="--dept-color:' + esc(C.deptColor(t.dept)) + '" data-task="' + esc(t.id) + '">' +
          '<h4>' + esc(t.title) + '</h4>' +
          '<div class="kc-meta">' +
            '<span>' + esc(p ? p.name : 'بدون مسؤول') + '</span>' +
            '<span>· ' + esc(d ? d.name : '—') + '</span>' +
            '<span ' + dueCls + '>· ' + esc(dueTxt) + '</span>' +
            (t.sample ? ' <span class="chip chip-sample">تجريبي</span>' : '') +
          '</div>' +
          '<div class="kc-actions">' +
            (st !== 'done' && C.canEdit() ? '<button class="btn btn-sm" data-advance="' + esc(t.id) + '">التالي ←</button>' : '') +
            '<button class="btn btn-sm btn-ghost" data-open-task="' + esc(t.id) + '">تفاصيل</button>' +
          '</div></div>';
      }).join('');
      return '<div class="kcol"><div class="kcol-head"><h3>' + esc(C.STATUS[st].ar) + ' <em style="color:#7d7689;font-size:10px">/ ' + esc(C.STATUS[st].en) + '</em></h3>' +
        '<span style="--col:' + C.STATUS[st].color + ';background:' + C.STATUS[st].color + '">' + list.length + '</span></div>' +
        (cards || '<div class="k-empty">مفيش مهام هنا.</div>') + '</div>';
    }).join('');
  }

  /* ---------- today ---------- */
  function renderToday() {
    var host = document.getElementById('todayGrid');
    if (!host) return;
    var today = C.todayISO();
    var t = C.visibleTasks();
    var groups = [
      { title: 'متأخر / Overdue', accent: '#ff4d9d', list: t.filter(function (x) { return x.status !== 'done' && x.due && x.due < today; }) },
      { title: 'المطلوب اليوم / Due today', accent: '#68e4ed', list: t.filter(function (x) { return x.status !== 'done' && x.due === today; }) },
      { title: 'مستني قرار المالك / Needs owner', accent: '#ffd166', list: t.filter(function (x) { return x.status === 'review'; }) }
    ];
    host.innerHTML = groups.map(function (g) {
      var items = g.list.map(function (x) {
        return '<button class="task-line" data-open-task="' + esc(x.id) + '">' +
          '<span class="tl-dot" style="background:' + esc(C.deptColor(x.dept)) + '"></span>' +
          '<span class="tl-title">' + esc(x.title) + '</span>' +
          '<span class="tl-due">' + esc(C.personName(x.owner)) + ' · ' + esc(C.fmtDate(x.due)) + '</span></button>';
      }).join('');
      return '<div class="today-col" style="--accent:' + g.accent + '"><h3>' + esc(g.title) + '<b>' + g.list.length + '</b></h3>' +
        (items || '<div class="k-empty">مفيش حاجة هنا.</div>') + '</div>';
    }).join('');
    var dt = document.getElementById('todayDate');
    if (dt) {
      var now = new Date();
      dt.textContent = C.fmtDate(C.todayISO()) + ' · ' + now.toLocaleDateString('ar-EG', { weekday: 'long' }) + ' · ' + S().meta.company;
    }
  }

  /* ---------- team ---------- */
  function renderTeam() {
    var host = document.getElementById('teamGrid');
    if (!host) return;
    var people = S().people.filter(function (p) {
      if (S().settings.role === 'client') return p.dept === 'mgmt';
      return true;
    });
    host.innerHTML = people.map(function (p) {
      var d = C.dept(p.dept);
      var t = C.TYPE_LABEL[p.type] || C.TYPE_LABEL.virtual;
      var open = C.openTasksOf(p.id).length;
      return '<button class="person-card" style="--dept-color:' + esc(C.deptColor(p.dept)) + '" data-person="' + esc(p.id) + '">' +
        '<div class="pc-top"><span class="pc-avatar" style="background:' + esc(C.deptColor(p.dept)) + '">' + esc(C.initials(p.name)) + '</span>' +
        '<div><h4>' + esc(p.name) + '</h4><p>' + esc(p.title) + '</p></div></div>' +
        '<ul class="pc-resp">' + (p.resp || []).slice(0, 2).map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
        '<div class="pc-foot">' +
          '<span class="chip ' + t.cls + '">' + esc(t.ar) + '</span>' +
          '<span class="avail avail-' + esc(p.availability) + '"><i></i>' + esc(C.AVAIL[p.availability] ? C.AVAIL[p.availability].ar : '') + '</span>' +
          '<span class="muted">' + open + ' مهمة مفتوحة</span>' +
        '</div></button>';
    }).join('');
  }

  /* ---------- leads ---------- */
  function renderLeads() {
    var host = document.getElementById('leadsWrap');
    if (!host) return;
    if (!S().settings.showLeads) {
      host.innerHTML = '<div class="note-box">قسم العملاء المحتملين مخفي. تقدر تظهره من <b>الإعدادات ← المبيعات</b>.</div>';
      return;
    }
    if (!S().leads.length) {
      host.innerHTML = '<div class="note-box">مفيش عملاء محتملين مسجلين. ضيف واحد من الزرار فوق.</div>';
      return;
    }
    var rows = S().leads.map(function (l) {
      return '<tr><td>' + esc(l.name) + (l.sample ? ' <span class="chip chip-sample">تجريبي</span>' : '') + '</td>' +
        '<td><span class="stage-pill">' + esc(l.stage) + '</span></td>' +
        '<td>' + esc(C.fmtDate(l.lastContact)) + '</td>' +
        '<td>' + esc(l.nextAction) + '</td>' +
        '<td>' + esc(C.fmtDate(l.nextDate)) + '</td>' +
        '<td>' + esc(C.personName(l.owner)) + '</td>' +
        '<td>' + (C.canEdit() ? '<button class="btn btn-sm" data-edit-lead="' + esc(l.id) + '">تعديل</button>' : '') + '</td></tr>';
    }).join('');
    host.innerHTML = '<table class="lead-table"><thead><tr><th>العميل</th><th>المرحلة</th><th>آخر تواصل</th><th>الإجراء التالي</th><th>موعده</th><th>المسؤول</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  /* ---------- header role select ---------- */
  function renderRoleSelect() {
    var sel = document.getElementById('roleSelect');
    if (!sel) return;
    var cur = S().settings.role;
    var opts = [
      { v: 'owner', t: 'مالك / Owner' },
      { v: 'team', t: 'فريق / Team' },
      { v: 'client', t: 'عميل / Client' }
    ];
    var html = opts.map(function (o) {
      return '<option value="' + o.v + '"' + (o.v === cur ? ' selected' : '') + '>' + o.t + '</option>';
    }).join('');
    if (cur === 'team') {
      html += S().people.map(function (p) {
        return '<option value="member:' + esc(p.id) + '"' + (S().settings.teamMemberId === p.id ? ' selected' : '') + '>— ' + esc(p.name) + '</option>';
      }).join('');
    }
    if (cur === 'client') {
      html += S().projects.map(function (p) {
        return '<option value="proj:' + esc(p.id) + '"' + (S().settings.clientProjectId === p.id ? ' selected' : '') + '>— ' + esc(p.name) + '</option>';
      }).join('');
    }
    sel.innerHTML = html;
  }

  /* ---------- settings ---------- */
  function renderSettings() {
    var host = document.getElementById('settingsBody');
    if (!host) return;
    if (!C.canEdit()) {
      host.innerHTML = '<div class="card"><h3>الإعدادات مقفولة في وضع ' + (S().settings.role === 'team' ? 'الفريق' : 'العميل') + '</h3>' +
        '<p>الإعدادات والصلاحيات للمالك بس. غيّر الوضع من فوق لـ «مالك / Owner».</p></div>';
      return;
    }
    var html = '';

    /* business */
    html += '<div class="card"><h3>بيانات النشاط <em>/ Business</em></h3><p>الاسم والمجال بيتغيروا هنا. الأسماء الحقيقية دي من ذاكرة المالك.</p>' +
      '<div class="field"><label>اسم الشركة / المشروع</label><input id="setCompany" value="' + esc(S().meta.company) + '"></div>' +
      '<div class="field"><label>الشعار النصي / Tagline</label><input id="setTagline" value="' + esc(S().meta.tagline) + '"></div>' +
      '<div class="field"><label>اسم المالك</label><input id="setOwnerName" value="' + esc(S().meta.ownerName) + '"></div>' +
      '<div class="note-box" id="brandPreview">الظاهر على الموقع دلوقتي: <b>' + esc(S().meta.company) + '</b> — في الهيدر فوق، عنوان التاب، لافتة الـ3D، ومركز القيادة.<br>الشعار النصي: <b>' + esc(S().meta.tagline || '—') + '</b> · المالك: <b>' + esc(S().meta.ownerName || '—') + '</b></div>' +
      '<div class="note-box">المجال: قناة جيمنج (يوتيوب/تيك توك/إنستجرام) + لعبة Cairo Taxi + كتب أطفال على أمازون + خدمة Upwork.<br>اللغة عربي RTL، والهوية من الموقع: #08080d / #ff4d9d / #68e4ed.</div>' +
      '<div style="margin-top:10px"><button class="btn btn-primary" id="saveBusiness">حفظ / Save</button></div></div>';

    /* people */
    var peopleRows = S().people.map(function (p) {
      var t = C.TYPE_LABEL[p.type] || C.TYPE_LABEL.virtual;
      return '<div class="list-row"><span class="lr-main"><b>' + esc(p.name) + '</b><small>' + esc(p.title) + ' · ' + esc(C.deptName(p.dept)) + '</small></span>' +
        '<span class="chip ' + t.cls + '">' + esc(t.ar) + '</span>' +
        '<button class="btn btn-sm" data-edit-person="' + esc(p.id) + '">تعديل</button>' +
        '<button class="btn btn-sm btn-danger" data-del-person="' + esc(p.id) + '">حذف</button></div>';
    }).join('');
    html += '<div class="card"><h3>الفريق <em>/ Team</em></h3><p>ضيف أو عدّل أو احذف. النوع بيفرّق بين حساب حقيقي، شخصية افتراضية، ومساعد AI.</p>' +
      peopleRows + '<div style="margin-top:10px"><button class="btn btn-primary" id="addPerson2">+ عضو جديد</button></div></div>';

    /* departments */
    var deptRows = S().departments.map(function (d) {
      return '<div class="list-row"><span class="lr-main"><b><span class="qn-dot" style="display:inline-block;background:' + esc(d.color) + ';margin-inline-end:6px"></span>' + esc(d.name) + '</b><small>' + esc(d.nameEn) + ' · ' + C.peopleOf(d.id).length + ' عضو</small></span>' +
        '<button class="btn btn-sm" data-edit-dept="' + esc(d.id) + '">تعديل</button>' +
        '<button class="btn btn-sm btn-danger" data-del-dept="' + esc(d.id) + '">حذف</button></div>';
    }).join('');
    html += '<div class="card"><h3>الأقسام <em>/ Departments</em></h3><p>كل قسم بيظهر كمنطقة في المكتب وله لونه.</p>' +
      deptRows + '<div style="margin-top:10px"><button class="btn btn-primary" id="addDept2">+ قسم جديد</button></div></div>';

    /* projects */
    var projRows = S().projects.map(function (p) {
      return '<div class="list-row"><span class="lr-main"><b>' + esc(p.name) + '</b><small>' + esc(p.nameEn || '') + '</small></span>' +
        '<button class="btn btn-sm btn-danger" data-del-project="' + esc(p.id) + '">حذف</button></div>';
    }).join('');
    html += '<div class="card"><h3>المشاريع <em>/ Projects</em></h3><p>كل مهمة بتتربط بمشروع.</p>' +
      projRows + '<div style="margin-top:10px"><button class="btn btn-primary" id="addProject2">+ مشروع جديد</button></div></div>';

    /* sales toggle */
    html += '<div class="card"><h3>المبيعات <em>/ Sales</em></h3><p>لو مش محتاج سجل العملاء المحتملين، اقفله ويختفي من القوايم.</p>' +
      '<label class="switch"><input type="checkbox" id="toggleLeads"' + (S().settings.showLeads ? ' checked' : '') + '><span>إظهار قسم العملاء المحتملين / Show leads</span></label>' +
      '<div class="note-box" style="margin-top:10px">سجل العملاء: المرحلة، آخر تواصل، الإجراء التالي وموعده.</div></div>';

    /* permissions */
    html += '<div class="card"><h3>الصلاحيات <em>/ Permissions</em></h3><p>جرّب الشكل اللي بيشوفه كل نوع مستخدم.</p>' +
      '<div class="field"><label>وضع العرض</label><select id="permRole">' +
        '<option value="owner"' + (S().settings.role === 'owner' ? ' selected' : '') + '>مالك — كل حاجة + الإعدادات</option>' +
        '<option value="team"' + (S().settings.role === 'team' ? ' selected' : '') + '>فريق — مهامه ومهام قسمه بس</option>' +
        '<option value="client"' + (S().settings.role === 'client' ? ' selected' : '') + '>عميل — مشروعه ومخرجاته بس</option>' +
      '</select></div>' +
      '<div class="note-box"><b>مهم:</b> الصلاحيات هنا محاكاة محلية — مفيش تسجيل دخول حقيقي ولا سيرفر، فأي حد فاتح الجهاز بيشوف كل حاجة. الصلاحيات الحقيقية محتاجة حسابات وربط خارجي.</div></div>';

    /* data */
    html += '<div class="card"><h3>البيانات <em>/ Data</em></h3><p>البيانات محفوظة على المتصفح ده (localStorage). الحفظ تلقائي بعد كل تعديل.</p>' +
      '<div class="row2"><button class="btn" id="exportBtn">تصدير JSON / Export</button>' +
      '<button class="btn" id="importBtn">استيراد JSON / Import</button></div>' +
      '<div style="margin-top:8px"><button class="btn" id="shareBtn">لينك لنقل البيانات لجهاز تاني / Sync link</button></div>' +
      '<div class="note-box" style="margin-top:10px" id="shareBox" hidden><b>اللينك ده فيه نسخة من بياناتك.</b> افتحه على الموبايل وهيتحمّل تلقائي.<br>' +
        '<input class="share-link" id="shareInput" readonly><div style="display:flex;gap:6px;margin-top:6px"><button class="btn btn-sm" id="copyShare">نسخ / Copy</button></div></div>' +
      '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">' +
        '<button class="btn btn-danger" id="delSample">حذف كل البيانات التجريبية</button>' +
        '<button class="btn btn-danger" id="resetAll">استعادة البيانات الأصلية</button></div>' +
      '<div class="note-box" style="margin-top:10px">حجم البيانات الحالي: <b id="storeSize">—</b></div></div>';

    /* integrations */
    var ints = [
      { n: 'تقويم Google / Calendar', d: 'مواعيد المهام والاجتماعات' },
      { n: 'مهام Google / Tasks', d: 'مزامنة المهام مع تطبيق المهام' },
      { n: 'Google Drive', d: 'مخرجات وتسليمات على الدرايف' },
      { n: 'GitHub', d: 'ربط المهام بالريبو والنشر' },
      { n: 'يوتيوب / YouTube', d: 'حالة الفيديوهات المجدولة' },
      { n: 'CRM خارجي', d: 'سجل العملاء المحتملين' },
      { n: 'Slack / WhatsApp', d: 'إشعارات الفريق' },
      { n: 'مزامنة بين الأجهزة / Cloud sync', d: 'سيرفر يحفظ نسخة واحدة لكل الأجهزة' }
    ];
    html += '<div class="card"><h3>التكاملات <em>/ Integrations</em></h3><p>كلها غير متصلة في النسخة دي، وبتظهر معطلة زي ما هي.</p>' +
      ints.map(function (i) {
        return '<div class="integration"><span class="int-main"><b>' + esc(i.n) + '</b><small>' + esc(i.d) + '</small></span>' +
          '<span class="chip">غير متصل</span><button class="btn btn-sm" disabled>ربط</button></div>';
      }).join('') +
      '<div class="note-box" style="margin-top:10px">مفيش أي إرسال أو نشر أو تغيير بيانات خارجية من التطبيق. أي ربط حقيقي محتاج موافقة المالك وبيتعمل من بره.</div></div>';

    /* about */
    html += '<div class="card"><h3>عن النسخة <em>/ About</em></h3>' +
      '<div class="d-kv"><dt>الإصدار</dt><dd>' + esc(S().meta.version) + '</dd>' +
      '<dt>البناء</dt><dd>' + esc(S().meta.builtAt) + '</dd>' +
      '<dt>الأسماء والأدوار</dt><dd>من ذاكرة المالك (8–9 ديسمبر 2026)</dd>' +
      '<dt>المهام</dt><dd>عيّنات معلّمة «تجريبي»</dd>' +
      '<dt>التخزين</dt><dd>localStorage على المتصفح</dd></div>' +
      '<div class="note-box" style="margin-top:10px">الفريق في التطبيق شخصيات افتراضية بيشغّلها الوكيل — مفيش حد منهم حساب حقيقي، ومفيش أي مهمة اتنفذت أو اتبعتت من هنا.</div></div>';

    host.innerHTML = '<div class="settings-grid">' + html + '</div>';

    var sz = 0;
    try { sz = (localStorage.getItem('zayro.office.v1') || '').length; } catch (e) { sz = 0; }
    var sizeEl = document.getElementById('storeSize');
    if (sizeEl) sizeEl.textContent = (sz / 1024).toFixed(1) + ' KB';
  }

  function renderTabs() {
    var showLeads = S().settings.showLeads;
    var tc = document.getElementById('tabClients');
    if (tc) tc.hidden = !showLeads;
    $$('.tab, .mobilenav button').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-view') === window.OfficeUI.view);
    });
    $$('.view').forEach(function (v) {
      v.classList.toggle('is-active', v.id === 'view-' + window.OfficeUI.view);
    });
  }

  /* ---------- brand: settings drive the visible identity ---------- */
  function applyBrand() {
    var m = S().meta || {};
    var name = (m.company || '').trim() || 'Zayro Clips';
    var b = document.getElementById('brandName');
    if (b) b.textContent = name;
    var logo = document.querySelector('.brand-logo');
    if (logo) logo.setAttribute('alt', name);
    document.title = 'مكتب إدارة ' + name + ' — المقر الافتراضي 3D / Management Office';
  }

  function renderAll() {
    applyBrand();
    renderQuickNav();
    renderTodayMini();
    renderKanban();
    renderToday();
    renderTeam();
    renderLeads();
    renderSettings();
    renderRoleSelect();
    renderTabs();
  }

  window.OfficeRender = { renderAll: renderAll, applyBrand: applyBrand, renderTabs: renderTabs, renderKanban: renderKanban, renderToday: renderToday, renderTodayMini: renderTodayMini, renderQuickNav: renderQuickNav, renderTeam: renderTeam, renderLeads: renderLeads, renderSettings: renderSettings, renderRoleSelect: renderRoleSelect };
})();
