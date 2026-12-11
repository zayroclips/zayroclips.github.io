/* ZAYRO OFFICE 2.0 — Enterprise extension
   Additive layer for the existing ZAYRO OFFICE 1.x application.
   Keeps OfficeCore, OfficeForms, OfficeRender, Office3D and Office2D intact.
*/
(function () {
  'use strict';
  var C = window.OfficeCore;
  if (!C) { console.error('ZAYRO OFFICE: OfficeCore not found. Load this file after boot.js.'); return; }

  var VIEWS = ['dashboard', 'business', 'finance', 'approvals'];
  var LABELS = [
    ['dashboard', 'الرئيسية', 'Dashboard'],
    ['business', 'الأعمال', 'Business'],
    ['finance', 'المالية', 'Finance'],
    ['approvals', 'القرارات', 'Approvals']
  ];
  var currencyFallback = 'USD';

  function S() { return C.state; }
  function esc(v) { return C.esc(v == null ? '' : v); }
  function money(n, currency) {
    var amount = Number(n || 0);
    try {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || currencyFallback, maximumFractionDigits: 2 }).format(amount);
    } catch (e) { return amount.toFixed(2) + ' ' + (currency || currencyFallback); }
  }
  function totalsByCurrency(entries, type) {
    var totals = {};
    entries.filter(function (x) { return !type || x.type === type; }).forEach(function (x) {
      var cur = x.currency || currencyFallback;
      totals[cur] = (totals[cur] || 0) + Number(x.amount || 0);
    });
    return Object.keys(totals).sort().map(function (cur) { return money(totals[cur], cur); });
  }
  function moneySummary(entries, type) {
    var values = totalsByCurrency(entries, type);
    return values.length ? values.join(' · ') : money(0, currencyFallback);
  }
  function today() { return C.todayISO(); }
  function ensureShape() {
    var s = S();
    if (!Array.isArray(s.businessUnits)) {
      s.businessUnits = [
        { id: 'unit-digital', name: 'Digital Services & Upwork', nameAr: 'الخدمات الرقمية وUpwork', description: 'Web design, development and digital services', color: '#68e4ed', active: true },
        { id: 'unit-zayro', name: 'ZAYRO CLIPS', nameAr: 'إنتاج المحتوى والألعاب', description: 'YouTube, TikTok, Instagram and X', color: '#ff4d9d', active: true },
        { id: 'unit-cairo', name: 'CAIRO TAXI', nameAr: 'تطوير الألعاب', description: 'Game development, releases and QA', color: '#8b7bff', active: true },
        { id: 'unit-web', name: 'Web & Digital Projects', nameAr: 'المواقع والمشاريع الرقمية', description: 'Websites, products and future ventures', color: '#ff936d', active: true }
      ];
    }
    if (!Array.isArray(s.financeEntries)) s.financeEntries = [];
    if (!Array.isArray(s.decisions)) s.decisions = [];
    if (!Array.isArray(s.calendarEvents)) s.calendarEvents = [];
    if (!Array.isArray(s.documents)) s.documents = [];
    if (!s.meta) s.meta = {};
    s.meta.productName = 'ZAYRO OFFICE';
    s.meta.productVersion = '2.0.0';
    s.settings.role = 'owner';
  }
  function ensureData() { ensureShape(); C.save(true); }
  function statCard(label, value, note, accent) {
    return '<article class="zo-stat" style="--zo-accent:' + accent + '"><span>' + label + '</span><strong>' + value + '</strong><small>' + note + '</small></article>';
  }
  function taskCounts() {
    var tasks = S().tasks || [];
    return {
      total: tasks.length,
      open: tasks.filter(function (t) { return t.status !== 'done'; }).length,
      review: tasks.filter(function (t) { return t.status === 'review'; }).length,
      overdue: tasks.filter(function (t) { return t.status !== 'done' && t.due && t.due < today(); }).length
    };
  }
  function projectProgress(project) {
    var list = S().tasks.filter(function (t) { return t.project === project.id; });
    if (!list.length) return 0;
    return Math.round(list.filter(function (t) { return t.status === 'done'; }).length / list.length * 100);
  }
  function setActive(view) {
    document.querySelectorAll('.view').forEach(function (el) { el.classList.remove('is-active'); });
    document.querySelectorAll('.tab, .mobilenav button').forEach(function (el) { el.classList.toggle('is-active', el.getAttribute('data-view') === view); });
    var target = document.getElementById('view-' + view);
    if (target) target.classList.add('is-active');
    if (window.OfficeUI) window.OfficeUI.view = view;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function injectShell() {
    var tabs = document.getElementById('tabs');
    var mobile = document.getElementById('mobileNav');
    var main = document.querySelector('.main');
    if (!tabs || !mobile || !main) return;
    LABELS.forEach(function (item) {
      if (!tabs.querySelector('[data-view="' + item[0] + '"]')) {
        var b = document.createElement('button');
        b.className = 'tab';
        b.setAttribute('data-view', item[0]);
        b.innerHTML = item[1] + ' <em>/ ' + item[2] + '</em>';
        tabs.insertBefore(b, tabs.firstChild);
      }
      if (!mobile.querySelector('[data-view="' + item[0] + '"]')) {
        var m = document.createElement('button');
        m.setAttribute('data-view', item[0]);
        m.textContent = item[1];
        mobile.insertBefore(m, mobile.firstChild);
      }
    });
    var views = {
      dashboard: '<section class="view" id="view-dashboard"><div id="zoDashboard"></div></section>',
      business: '<section class="view" id="view-business"><div id="zoBusiness"></div></section>',
      finance: '<section class="view" id="view-finance"><div id="zoFinance"></div></section>',
      approvals: '<section class="view" id="view-approvals"><div id="zoApprovals"></div></section>'
    };
    Object.keys(views).forEach(function (key) {
      if (!document.getElementById('view-' + key)) main.insertAdjacentHTML('afterbegin', views[key]);
    });
    var oldGo = window.OfficeUI && window.OfficeUI.go;
    if (window.OfficeUI && !window.OfficeUI.__enterpriseWrapped) {
      window.OfficeUI.go = function (view) {
        if (VIEWS.indexOf(view) !== -1) {
          setActive(view);
          render(view);
          return;
        }
        if (oldGo) oldGo(view);
      };
      window.OfficeUI.__enterpriseWrapped = true;
    }
    // Owner-only interface: remove the demo role switcher. This is not a substitute for server authentication.
    var role = document.getElementById('roleSelect');
    if (role) role.closest('.role-select') ? role.closest('.role-select').remove() : role.remove();
    S().settings.role = 'owner';
  }
  function renderDashboard() {
    var host = document.getElementById('zoDashboard');
    if (!host) return;
    var c = taskCounts(), pending = S().decisions.filter(function (d) { return d.status === 'pending'; }).length;
    var entries = S().financeEntries;
    var incomeSummary = moneySummary(entries, 'income');
    var expenseSummary = moneySummary(entries, 'expense');
    var projects = S().projects || [];
    var projectCards = projects.map(function (p) {
      var pct = projectProgress(p);
      var count = S().tasks.filter(function (t) { return t.project === p.id; }).length;
      return '<article class="zo-project"><div class="zo-project-top"><div><b>' + esc(p.name) + '</b><small>' + esc(p.nameEn || '') + '</small></div><strong>' + pct + '%</strong></div><div class="zo-progress"><i style="width:' + pct + '%"></i></div><small>' + count + ' tasks · <a href="#" data-zo-go="business">Manage</a></small></article>';
    }).join('');
    var units = S().businessUnits.map(function (u) {
      return '<article class="zo-unit"><span class="zo-dot" style="background:' + esc(u.color) + '"></span><div><b>' + esc(u.name) + '</b><small>' + esc(u.nameAr) + '</small></div><span class="zo-active">' + (u.active ? 'ACTIVE' : 'PAUSED') + '</span></article>';
    }).join('');
    var activity = (S().activity || []).slice(0, 6).map(function (a) {
      return '<li><span></span><div>' + esc(a.text) + '<small>' + esc(C.fmtDateTime(a.at)) + '</small></div></li>';
    }).join('') || '<li class="zo-empty">لا توجد أنشطة مسجلة بعد.</li>';
    host.innerHTML =
      '<div class="zo-page-head"><div><span class="zo-eyebrow">' + esc(((S().meta.company || 'Zayro Clips') + ' · CENTRAL CONTROL').toUpperCase()) + '</span><h1>مركز القيادة <em>/ Executive Overview</em></h1><p>' + esc(S().meta.tagline || 'نظرة موحدة على المشاريع والمهام والقرارات والموارد.') + '</p></div><div class="zo-head-actions"><button class="btn" data-zo-go="office">فتح المقر 3D / 2D</button><button class="btn btn-primary" data-zo-add="task">+ مهمة جديدة</button></div></div>' +
      '<div class="zo-stats">' +
      statCard('المشاريع / PROJECTS', projects.length, 'مشاريع مسجلة', '#68e4ed') +
      statCard('المهام المفتوحة / OPEN TASKS', c.open, c.total + ' إجمالي المهام', '#ffd166') +
      statCard('المتأخرة / OVERDUE', c.overdue, 'تحتاج متابعة', '#ff936d') +
      statCard('الموافقات / APPROVALS', pending, 'قرارات تنتظر المالك', '#ff4d9d') +
      '</div>' +
      '<div class="zo-dashboard-grid"><section class="zo-panel"><div class="zo-panel-head"><h2>محفظة المشاريع <em>/ Project Portfolio</em></h2><button class="btn btn-sm" data-zo-go="business">إدارة الأعمال</button></div><div class="zo-project-grid">' + (projectCards || '<p class="zo-empty">لا توجد مشاريع بعد.</p>') + '</div></section>' +
      '<section class="zo-panel"><div class="zo-panel-head"><h2>وحدات الأعمال <em>/ Business Units</em></h2><button class="btn btn-sm" data-zo-go="business">عرض الكل</button></div><div class="zo-unit-list">' + units + '</div></section>' +
      '<section class="zo-panel"><div class="zo-panel-head"><h2>الملخص المالي <em>/ Finance Snapshot</em></h2><button class="btn btn-sm" data-zo-go="finance">فتح المالية</button></div><div class="zo-finance-snapshot"><div><small>إيرادات مسجلة</small><b>' + incomeSummary + '</b></div><div><small>مصروفات مسجلة</small><b>' + expenseSummary + '</b></div><div><small>الصافي</small><b>يُحسب لكل عملة في سجل المالية</b></div></div><p class="zo-note">الأرقام لا تشمل أي حسابات خارجية ما لم تُدخل يدويًا أو تربط مصدرًا ماليًا.</p></section>' +
      '<section class="zo-panel"><div class="zo-panel-head"><h2>آخر الأنشطة <em>/ Activity Log</em></h2><button class="btn btn-sm" data-zo-go="approvals">الموافقات</button></div><ul class="zo-activity">' + activity + '</ul></section></div>';
  }
  function renderBusiness() {
    var host = document.getElementById('zoBusiness');
    if (!host) return;
    var units = S().businessUnits.map(function (u) {
      return '<article class="zo-business-card" style="--zo-accent:' + esc(u.color) + '"><div class="zo-business-card-head"><span class="zo-dot"></span><span class="zo-active">' + (u.active ? 'ACTIVE' : 'PAUSED') + '</span></div><h3>' + esc(u.name) + '</h3><b>' + esc(u.nameAr) + '</b><p>' + esc(u.description) + '</p><button class="btn btn-sm" data-zo-unit-edit="' + esc(u.id) + '">تعديل الوحدة</button></article>';
    }).join('');
    var depts = S().departments.map(function (d) {
      var open = S().tasks.filter(function (t) { return t.dept === d.id && t.status !== 'done'; }).length;
      return '<div class="zo-list-row"><span class="zo-dot" style="background:' + esc(d.color) + '"></span><div><b>' + esc(d.name) + '</b><small>' + esc(d.nameEn) + ' · ' + C.peopleOf(d.id).length + ' أعضاء</small></div><strong>' + open + ' مهام مفتوحة</strong><button class="btn btn-sm" data-edit-dept="' + esc(d.id) + '">تعديل</button></div>';
    }).join('');
    var projects = S().projects.map(function (p) {
      return '<div class="zo-list-row"><span class="zo-dot" style="background:#68e4ed"></span><div><b>' + esc(p.name) + '</b><small>' + esc(p.nameEn || '') + '</small></div><strong>' + projectProgress(p) + '%</strong><button class="btn btn-sm" data-del-project="' + esc(p.id) + '">حذف</button></div>';
    }).join('');
    host.innerHTML = '<div class="zo-page-head"><div><span class="zo-eyebrow">ORGANIZATION DESIGN</span><h1>الأعمال والإدارات <em>/ Business Structure</em></h1><p>أضف وحدات أعمال ومشاريع وأقسامًا دون تغيير بنية التطبيق.</p></div><div class="zo-head-actions"><button class="btn btn-primary" data-zo-add="unit">+ وحدة أعمال</button><button class="btn" data-zo-add="dept">+ قسم</button><button class="btn" data-zo-add="project">+ مشروع</button></div></div>' +
      '<section class="zo-panel"><div class="zo-panel-head"><h2>وحدات الأعمال / Business Units</h2></div><div class="zo-business-grid">' + units + '</div></section>' +
      '<div class="zo-two-col"><section class="zo-panel"><div class="zo-panel-head"><h2>الإدارات / Departments</h2><span>' + S().departments.length + ' إدارات</span></div><div class="zo-list">' + depts + '</div></section><section class="zo-panel"><div class="zo-panel-head"><h2>المشاريع / Projects</h2><span>' + S().projects.length + ' مشاريع</span></div><div class="zo-list">' + projects + '</div></section></div>';
  }
  function renderFinance() {
    var host = document.getElementById('zoFinance');
    if (!host) return;
    var rows = S().financeEntries.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).map(function (x) {
      return '<div class="zo-fin-row"><span class="zo-fin-type ' + x.type + '">' + (x.type === 'income' ? 'إيراد' : 'مصروف') + '</span><div><b>' + esc(x.title) + '</b><small>' + esc(x.date) + ' · ' + esc(x.category || 'عام') + '</small></div><strong class="' + x.type + '">' + (x.type === 'income' ? '+' : '−') + money(x.amount, x.currency) + '</strong><button class="btn btn-sm" data-zo-fin-del="' + esc(x.id) + '">حذف</button></div>';
    }).join('');
    var inc = moneySummary(S().financeEntries, 'income');
    var exp = moneySummary(S().financeEntries, 'expense');
    host.innerHTML = '<div class="zo-page-head"><div><span class="zo-eyebrow">FINANCE CONTROL</span><h1>الإدارة المالية <em>/ Finance</em></h1><p>سجل مبسط للإيرادات والمصروفات حسب المشروع والعملة. لا يتم جمع عملات مختلفة في إجمالي واحد.</p></div><button class="btn btn-primary" data-zo-add="finance">+ حركة مالية</button></div>' +
      '<div class="zo-stats">' + statCard('الإيرادات / INCOME', inc, 'مجمعة حسب العملة', '#7ee787') + statCard('المصروفات / EXPENSES', exp, 'مجمعة حسب العملة', '#ff936d') + statCard('الصافي / NET', 'حسب كل عملة', 'راجع تفاصيل السجلات', '#68e4ed') + '</div>' +
      '<section class="zo-panel"><div class="zo-panel-head"><h2>سجل الحركات / Transactions</h2><span>' + S().financeEntries.length + ' سجلات</span></div><div class="zo-list">' + (rows || '<p class="zo-empty">لا توجد حركات مالية. أضف أول إيراد أو مصروف.</p>') + '</div></section>';
  }
  function renderApprovals() {
    var host = document.getElementById('zoApprovals');
    if (!host) return;
    var rows = S().decisions.slice().sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); }).map(function (d) {
      var status = d.status === 'approved' ? 'معتمد' : d.status === 'rejected' ? 'مرفوض' : 'بانتظار القرار';
      return '<article class="zo-decision"><div><span class="zo-eyebrow">' + esc(d.category || 'قرار إداري') + ' · ' + esc(C.fmtDateTime(d.createdAt)) + '</span><h3>' + esc(d.title) + '</h3><p>' + esc(d.details || '') + '</p><span class="zo-decision-status ' + esc(d.status) + '">' + status + '</span></div>' +
        (d.status === 'pending' ? '<div class="zo-decision-actions"><button class="btn btn-primary btn-sm" data-zo-decision="' + esc(d.id) + '" data-zo-status="approved">اعتماد</button><button class="btn btn-sm btn-danger" data-zo-decision="' + esc(d.id) + '" data-zo-status="rejected">رفض</button></div>' : '') + '</article>';
    }).join('');
    host.innerHTML = '<div class="zo-page-head"><div><span class="zo-eyebrow">CEO APPROVAL GATE</span><h1>مركز القرارات <em>/ Approvals</em></h1><p>القرارات التي تحتاج اعتماد المالك تُحفظ في سجل مركزي.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn" href="#doc-permissions" data-doc="doc-permissions">مصفوفة الصلاحيات المعتمدة</a><button class="btn btn-primary" data-zo-add="decision">+ طلب قرار</button></div></div><section class="zo-panel"><div class="zo-panel-head"><h2>سجل القرارات / Decision Register</h2><span>' + S().decisions.filter(function (d) { return d.status === 'pending'; }).length + ' بانتظار الاعتماد</span></div><div class="zo-decision-list">' + (rows || '<p class="zo-empty">لا توجد قرارات مسجلة حتى الآن.</p>') + '</div></section>';
  }
  function render(view) {
    ensureShape();
    if (view === 'dashboard') renderDashboard();
    if (view === 'business') renderBusiness();
    if (view === 'finance') renderFinance();
    if (view === 'approvals') renderApprovals();
  }
  function openAddUnit(unitId) {
    var unit = unitId ? S().businessUnits.find(function (u) { return u.id === unitId; }) : null;
    C.openModal(unit ? 'تعديل وحدة أعمال / Edit Business Unit' : 'إضافة وحدة أعمال / Add Business Unit',
      '<div class="field"><label>الاسم / Name</label><input id="zoUnitName" maxlength="80" value="' + esc(unit ? unit.name : '') + '"></div><div class="field"><label>الاسم العربي / Arabic Name</label><input id="zoUnitAr" maxlength="80" value="' + esc(unit ? unit.nameAr : '') + '"></div><div class="field"><label>الوصف / Description</label><textarea id="zoUnitDesc" rows="3">' + esc(unit ? unit.description : '') + '</textarea></div><div class="field"><label>اللون / Color</label><input id="zoUnitColor" type="color" value="' + esc(unit ? unit.color : '#68e4ed') + '"></div><input id="zoUnitId" type="hidden" value="' + esc(unit ? unit.id : '') + '">',
      '<button class="btn btn-primary" id="zoUnitSave">حفظ / Save</button><button class="btn" id="modalClose">إلغاء</button>');
  }
  function openFinance() {
    C.openModal('حركة مالية / Finance Entry',
      '<div class="field"><label>النوع / Type</label><select id="zoFinType"><option value="income">إيراد / Income</option><option value="expense">مصروف / Expense</option></select></div><div class="field"><label>الوصف / Title</label><input id="zoFinTitle" maxlength="100"></div><div class="field"><label>المبلغ / Amount</label><input id="zoFinAmount" type="number" min="0.01" step="0.01"></div><div class="field"><label>العملة / Currency</label><select id="zoFinCurrency"><option>USD</option><option>EUR</option><option>EGP</option></select></div><div class="field"><label>التصنيف / Category</label><input id="zoFinCategory" maxlength="60" placeholder="Software, client payment..."></div><div class="field"><label>التاريخ / Date</label><input id="zoFinDate" type="date" value="' + today() + '"></div><div class="field"><label>المشروع / Project</label><select id="zoFinProject"><option value="">عام / General</option>' + S().projects.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>'; }).join('') + '</select></div>',
      '<button class="btn btn-primary" id="zoFinSave">حفظ / Save</button><button class="btn" id="modalClose">إلغاء</button>');
  }
  function openDecision() {
    C.openModal('طلب قرار / Decision Request',
      '<div class="field"><label>عنوان القرار / Title</label><input id="zoDecisionTitle" maxlength="120"></div><div class="field"><label>التصنيف / Category</label><select id="zoDecisionCategory"><option>ميزانية</option><option>مشروع جديد</option><option>نشر ومحتوى</option><option>تعاقد</option><option>تشغيل</option><option>أخرى</option></select></div><div class="field"><label>التفاصيل / Details</label><textarea id="zoDecisionDetails" rows="4"></textarea></div>',
      '<button class="btn btn-primary" id="zoDecisionSave">إرسال للاعتماد</button><button class="btn" id="modalClose">إلغاء</button>');
  }
  function onClick(e) {
    var t = e.target.closest('[data-zo-go], [data-zo-add], [data-zo-fin-del], [data-zo-decision], [data-zo-unit-edit], [data-zo-status], #zoUnitSave, #zoFinSave, #zoDecisionSave');
    if (!t) return;
    if (t.hasAttribute('data-zo-unit-edit')) { openAddUnit(t.getAttribute('data-zo-unit-edit')); return; }
    if (t.hasAttribute('data-zo-go')) { e.preventDefault(); window.OfficeUI.go(t.getAttribute('data-zo-go')); return; }
    if (t.hasAttribute('data-zo-add')) {
      var what = t.getAttribute('data-zo-add');
      if (what === 'unit') openAddUnit();
      if (what === 'finance') openFinance();
      if (what === 'decision') openDecision();
      if (what === 'task') window.OfficeForms.task();
      if (what === 'dept') window.OfficeForms.dept();
      if (what === 'project') window.OfficeForms.project();
      return;
    }
    if (t.id === 'zoUnitSave') {
      var name = document.getElementById('zoUnitName').value.trim();
      if (!name) return C.toast('اكتب اسم وحدة الأعمال');
      var unitId = document.getElementById('zoUnitId').value;
      var existingUnit = unitId ? S().businessUnits.find(function (u) { return u.id === unitId; }) : null;
      var unitData = { name: name, nameAr: document.getElementById('zoUnitAr').value.trim() || name, description: document.getElementById('zoUnitDesc').value.trim(), color: document.getElementById('zoUnitColor').value, active: true };
      if (existingUnit) Object.keys(unitData).forEach(function (k) { existingUnit[k] = unitData[k]; });
      else S().businessUnits.push(Object.assign({ id: C.uid('unit') }, unitData));
      OfficeStore.upsert('businessUnits', Object.assign({}, existingUnit || { id: C.uid('unit') }, unitData), (existingUnit ? 'تعديل' : 'إضافة') + ' وحدة أعمال: ' + name); C.closeModal(); renderBusiness(); C.toast('تم حفظ وحدة الأعمال'); return;
    }
    if (t.id === 'zoFinSave') {
      var amount = Number(document.getElementById('zoFinAmount').value);
      var title = document.getElementById('zoFinTitle').value.trim();
      if (!title || !(amount > 0)) return C.toast('أدخل وصفًا ومبلغًا صحيحًا');
      S().financeEntries.push({ id: C.uid('fin'), type: document.getElementById('zoFinType').value, title: title, amount: amount, currency: document.getElementById('zoFinCurrency').value, category: document.getElementById('zoFinCategory').value.trim(), date: document.getElementById('zoFinDate').value || today(), project: document.getElementById('zoFinProject').value, createdAt: new Date().toISOString() });
      C.log('إضافة حركة مالية: ' + title); C.save(true); C.closeModal(); renderFinance(); C.toast('تم حفظ الحركة المالية'); return;
    }
    if (t.id === 'zoDecisionSave') {
      var title2 = document.getElementById('zoDecisionTitle').value.trim();
      if (!title2) return C.toast('اكتب عنوان القرار');
      S().decisions.unshift({ id: C.uid('decision'), title: title2, category: document.getElementById('zoDecisionCategory').value, details: document.getElementById('zoDecisionDetails').value.trim(), status: 'pending', createdAt: new Date().toISOString(), decidedAt: null });
      OfficeStore.upsert('decisions', S().decisions[0], 'طلب قرار جديد: ' + title2); C.closeModal(); renderApprovals(); C.toast('تم تسجيل القرار'); return;
    }
    if (t.hasAttribute('data-zo-fin-del')) {
      var fid = t.getAttribute('data-zo-fin-del');
      C.confirmAction('حذف الحركة المالية؟', function () { S().financeEntries = S().financeEntries.filter(function (x) { return x.id !== fid; }); C.save(true); renderFinance(); });
      return;
    }
    if (t.hasAttribute('data-zo-decision')) {
      var did = t.getAttribute('data-zo-decision'), status = t.getAttribute('data-zo-status');
      var decision = S().decisions.find(function (x) { return x.id === did; });
      if (decision && (status === 'approved' || status === 'rejected')) {
        decision.status = status; decision.decidedAt = new Date().toISOString();
        OfficeStore.upsert('decisions', decision, 'قرار ' + (status === 'approved' ? 'معتمد' : 'مرفوض') + ': ' + decision.title); renderApprovals(); C.toast(status === 'approved' ? 'تم اعتماد القرار' : 'تم رفض القرار');
      }
    }
  }
  function init() {
    ensureData();
    injectShell();
    document.addEventListener('click', onClick);
    // Keep the existing renderer's hook and add the enterprise refresh layer.
    var oldHook = window.OfficeHooks && window.OfficeHooks.afterSave;
    window.OfficeHooks = window.OfficeHooks || {};
    window.OfficeHooks.afterSave = function () {
      if (oldHook) oldHook();
      var active = window.OfficeUI && window.OfficeUI.view;
      if (VIEWS.indexOf(active) !== -1) render(active);
    };
    // Default entry is the executive dashboard unless the URL points at a specific view (#doc-admin …).
    var hv = (location.hash || '').replace(/^#/, '').split('&')[0];
    window.OfficeUI.go((hv && hv.indexOf('s=') !== 0) ? hv : 'dashboard');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
