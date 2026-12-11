/* ZAYRO CLIPS — Virtual Office · detail panels (drawer) */
(function () {
  'use strict';
  var C = window.OfficeCore;
  function S() { return C.state; }
  function esc(s) { return C.esc(s); }

  function openDrawer(html) {
    var d = document.getElementById('drawer');
    document.getElementById('drawerBody').innerHTML = html;
    d.classList.add('open');
    d.setAttribute('aria-hidden', 'false');
    document.getElementById('scrim').hidden = false;
    document.body.classList.add('locked');
  }
  function closeDrawer() {
    var d = document.getElementById('drawer');
    d.classList.remove('open');
    d.setAttribute('aria-hidden', 'true');
    document.getElementById('scrim').hidden = true;
    document.body.classList.remove('locked');
  }

  function statusChip(st) {
    var s = C.STATUS[st] || C.STATUS.new;
    return '<span class="chip" style="border-color:' + s.color + '66;color:' + s.color + ';background:' + s.color + '14">' + esc(s.ar) + ' / ' + esc(s.en) + '</span>';
  }
  function typeChip(t) {
    var l = C.TYPE_LABEL[t] || C.TYPE_LABEL.virtual;
    return '<span class="chip ' + l.cls + '">' + esc(l.ar) + '</span>';
  }

  /* ---------- person ---------- */
  function personPanel(id) {
    var p = C.person(id);
    if (!p) return;
    var d = C.dept(p.dept);
    var tasks = C.state.tasks.filter(function (t) { return t.owner === p.id; });
    var open = tasks.filter(function (t) { return t.status !== 'done'; });
    var done = tasks.filter(function (t) { return t.status === 'done'; });
    var html = '';
    html += '<div class="d-head"><span class="d-avatar" style="background:' + esc(C.deptColor(p.dept)) + '">' + esc(C.initials(p.name)) + '</span>' +
      '<div><h3>' + esc(p.name) + '</h3><p>' + esc(p.title) + ' · ' + esc(d ? d.name : 'بدون قسم') + '</p></div></div>';
    html += '<div class="d-chips">' + typeChip(p.type) +
      '<span class="avail avail-' + esc(p.availability) + '"><i></i>' + esc(C.AVAIL[p.availability] ? C.AVAIL[p.availability].ar : '') + '</span>' +
      (p.sample ? '<span class="chip chip-sample">تجريبي</span>' : '') + '</div>';

    html += '<div class="d-section"><h4>المسؤوليات / Responsibilities</h4><ul class="d-list">' +
      (p.resp || []).map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></div>';

    html += '<div class="d-section"><h4>بيسلّم إيه ولمين / Delivers</h4><dl class="d-kv">' +
      '<dt>بيسلّم</dt><dd>' + esc((p.delivers && p.delivers.what) || '—') + '</dd>' +
      '<dt>لمين</dt><dd>' + esc((p.delivers && p.delivers.to) || '—') + '</dd></dl></div>';

    html += '<div class="d-section"><h4>المهام الحالية (' + open.length + ')</h4>' +
      (open.length ? open.map(taskLine).join('') : '<div class="k-empty">مفيش مهام مفتوحة.</div>') +
      (done.length ? '<div class="muted" style="margin-top:6px">خلص ' + done.length + ' مهمة</div>' : '') + '</div>';

    html += '<div class="d-section"><h4>آخر تحديث / Last update</h4><p style="font-size:12.5px;color:#cfc7d4;line-height:1.8;margin:0">' + esc(p.lastUpdate || 'مفيش تحديث مسجل.') + '</p></div>';

    html += '<div class="d-section"><h4>التوفر / Availability <span class="muted">(يدوي)</span></h4>' +
      (C.canEdit() ? '<div class="field"><select id="personAvail">' + Object.keys(C.AVAIL).map(function (k) {
        return '<option value="' + k + '"' + (p.availability === k ? ' selected' : '') + '>' + esc(C.AVAIL[k].ar) + ' / ' + esc(C.AVAIL[k].en) + '</option>';
      }).join('') + '</select><span class="hint">مفيش مصدر حقيقي للتوفر، فبيتظبط بإيدك.</span></div>' : '<p class="muted">' + esc(C.AVAIL[p.availability] ? C.AVAIL[p.availability].ar : '') + '</p>') +
      '</div>';

    if (C.canEdit()) {
      html += '<div class="d-actions"><button class="btn btn-primary" data-new-task-for="' + esc(p.id) + '">+ أسند مهمة</button>' +
        '<button class="btn" data-edit-person="' + esc(p.id) + '">تعديل</button>' +
        '<button class="btn btn-danger" data-del-person="' + esc(p.id) + '">حذف</button></div>';
    }
    openDrawer(html);
    var av = document.getElementById('personAvail');
    if (av) av.onchange = function () {
      p.availability = av.value;
      OfficeStore.upsert('people', p, 'تغيّر توفر ' + p.name + ' لـ ' + C.AVAIL[av.value].ar); C.toast('اتحفظ');
    };
  }

  function taskLine(t) {
    return '<button class="task-line" data-open-task="' + esc(t.id) + '">' +
      '<span class="tl-dot" style="background:' + esc(C.deptColor(t.dept)) + '"></span>' +
      '<span class="tl-title">' + esc(t.title) + '</span>' +
      '<span class="tl-due">' + esc(C.STATUS[t.status].ar) + ' · ' + esc(C.fmtDate(t.due)) + '</span></button>';
  }

  /* ---------- department ---------- */
  function deptPanel(id) {
    var d = C.dept(id);
    if (!d) return;
    var ppl = C.peopleOf(id);
    var tasks = C.state.tasks.filter(function (t) { return t.dept === id; });
    var open = tasks.filter(function (t) { return t.status !== 'done'; });
    var counts = C.STATUS_ORDER.map(function (k) {
      var n = tasks.filter(function (t) { return t.status === k; }).length;
      return '<span class="chip" style="border-color:' + C.STATUS[k].color + '55;color:' + C.STATUS[k].color + '">' + esc(C.STATUS[k].ar) + ' ' + n + '</span>';
    }).join(' ');
    var html = '<div class="d-head"><span class="d-avatar" style="background:' + esc(d.color) + '">' + esc(d.name.slice(0, 2)) + '</span>' +
      '<div><h3>' + esc(d.name) + '</h3><p>' + esc(d.nameEn) + '</p></div></div>';
    html += '<div class="d-chips">' + counts + '</div>';
    html += '<div class="d-section"><h4>الفريق (' + ppl.length + ')</h4><div class="pb-people">' +
      ppl.map(function (p) {
        return '<button class="pb-person" data-person="' + esc(p.id) + '"><i style="background:' + esc(C.AVAIL[p.availability].color) + '"></i>' + esc(p.name) + '</button>';
      }).join('') + '</div></div>';
    html += '<div class="d-section"><h4>المهام المفتوحة (' + open.length + ')</h4>' +
      (open.length ? open.map(taskLine).join('') : '<div class="k-empty">مفيش مهام مفتوحة في القسم ده.</div>') + '</div>';
    if (C.canEdit()) {
      html += '<div class="d-actions"><button class="btn btn-primary" data-new-task-dept="' + esc(id) + '">+ مهمة للقسم</button>' +
        '<button class="btn" data-edit-dept="' + esc(id) + '">تعديل القسم</button></div>';
    }
    openDrawer(html);
  }

  /* ---------- task ---------- */
  function taskPanel(id) {
    var t = C.task(id);
    if (!t) return;
    var owner = C.person(t.owner);
    var d = C.dept(t.dept);
    var dd = C.daysDiff(t.due);
    var dueTxt = t.due ? (C.fmtDate(t.due) + (dd === null ? '' : (dd < 0 ? ' (متأخر ' + Math.abs(dd) + ' يوم)' : dd === 0 ? ' (النهاردة)' : ' (بعد ' + dd + ' يوم)'))) : 'بدون موعد';
    var html = '<div class="d-head"><span class="d-avatar" style="background:' + esc(C.deptColor(t.dept)) + '">' + esc((d ? d.name : '؟').slice(0, 2)) + '</span>' +
      '<div><h3>' + esc(t.title) + '</h3><p>' + esc(C.projectName(t.project)) + ' · ' + esc(d ? d.name : '—') + '</p></div></div>';
    html += '<div class="d-chips">' + statusChip(t.status) + (t.sample ? '<span class="chip chip-sample">بيانات تجريبية</span>' : '') + '</div>';
    html += '<div class="d-section"><dl class="d-kv">' +
      '<dt>المسؤول عن التسليم</dt><dd>' + (owner ? '<button class="pb-person" data-person="' + esc(owner.id) + '"><i style="background:' + esc(C.deptColor(owner.dept)) + '"></i>' + esc(owner.name) + '</button>' : 'بدون مسؤول') + '</dd>' +
      '<dt>الموعد</dt><dd>' + esc(dueTxt) + '</dd>' +
      '<dt>المخرج المطلوب</dt><dd>' + esc(t.output || '—') + '</dd>' +
      '</dl></div>';

    if (C.canEdit()) {
      html += '<div class="d-section"><h4>الحالة / Status</h4><div class="field"><select id="taskStatus">' + C.statusOptions(t.status) + '</select></div>' +
        '<button class="btn btn-primary btn-sm" id="moveDeptBtn">تسليم لقسم تاني / Hand off</button></div>';
    }

    html += '<div class="d-section"><h4>سجل التسليم / Handoff log</h4><div class="timeline">' +
      ((t.history || []).length ? t.history.slice().reverse().map(function (h) {
        var from = C.deptName(h.from), to = C.deptName(h.to);
        return '<div class="tl-item"><b>' + esc(from) + ' ← ' + esc(to) + '</b><br>' + esc(h.what || '') +
          (h.next ? '<br><span class="muted">الخطوة الجاية على: ' + esc(C.personName(h.next)) + '</span>' : '') +
          '<small>' + esc(C.fmtDateTime(h.at)) + ' · ' + esc(C.personName(h.by)) + '</small></div>';
      }).join('') : '<div class="k-empty">مفيش تسليم مسجل لسه.</div>') + '</div></div>';

    if (C.canEdit()) {
      html += '<div class="d-actions"><button class="btn" data-edit-task="' + esc(t.id) + '">تعديل</button>' +
        '<button class="btn btn-danger" data-del-task="' + esc(t.id) + '">حذف</button></div>';
    }
    openDrawer(html);

    var sel = document.getElementById('taskStatus');
    if (sel) sel.onchange = function () {
      var from = t.status, to = sel.value;
      t.status = to;
      C.stampStatus(t, to);
      t.history.push({ at: new Date().toISOString(), from: t.dept, to: t.dept, by: t.owner, what: 'تغيّر الحالة: ' + C.STATUS[from].ar + ' ← ' + C.STATUS[to].ar, next: t.owner });
      C.log(t.title + ': ' + C.STATUS[from].ar + ' ← ' + C.STATUS[to].ar);
      var ownerP = C.person(t.owner);
      if (ownerP) ownerP.lastUpdate = t.title + ' — ' + C.STATUS[to].ar + ' (' + C.fmtDateTime(new Date().toISOString()) + ')';
      C.save();
      C.toast('الحالة اتغيرت لـ ' + C.STATUS[to].ar);
      taskPanel(id);
    };
    var hb = document.getElementById('moveDeptBtn');
    if (hb) hb.onclick = function () { window.OfficeForms.handoff(id); };
  }

  /* ---------- reception / meeting / board ---------- */
  function receptionPanel() {
    var visitors = C.state.tasks.filter(function (t) { return t.status === 'review'; });
    var html = '<div class="d-head"><span class="d-avatar" style="background:#68e4ed">★</span>' +
      '<div><h3>الاستقبال</h3><p>Reception · مدخل المقر</p></div></div>';
    html += '<div class="d-section"><h4>داخل المقر دلوقتي</h4><p style="font-size:12.5px;line-height:1.8;color:#cfc7d4;margin:0">' +
      C.state.people.length + ' عضو فريق · ' + C.state.departments.length + ' أقسام · ' + C.state.tasks.filter(function (t) { return t.status !== 'done'; }).length + ' مهمة مفتوحة</p></div>';
    html += '<div class="d-section"><h4>مستني مراجعة قبل ما يدخل النشر (' + visitors.length + ')</h4>' +
      (visitors.length ? visitors.map(taskLine).join('') : '<div class="k-empty">مفيش حاجة في الانتظار.</div>') + '</div>';
    html += '<div class="d-section"><div class="note-box">الاستقبال بيستقبل التسليمات اللي بانتظار مراجعة، وبعدين بتروح للقسم اللي عليه الدور.</div></div>';
    openDrawer(html);
  }

  function meetingPanel() {
    var list = C.state.meetings || [];
    var html = '<div class="d-head"><span class="d-avatar" style="background:#8b7bff">◫</span>' +
      '<div><h3>غرفة الاجتماعات</h3><p>Meeting room</p></div></div>';
    html += '<div class="d-section"><h4>الاجتماعات</h4>' +
      (list.length ? list.map(function (m) {
        return '<div class="task-line" style="cursor:default"><span class="tl-dot" style="background:#8b7bff"></span>' +
          '<span class="tl-title">' + esc(m.title) + '</span><span class="tl-due">' + esc(C.fmtDateTime(m.at)) + '</span></div>';
      }).join('') : '<div class="k-empty">مفيش اجتماعات مسجلة.</div>') + '</div>';
    if (C.canEdit()) {
      html += '<div class="d-section"><div class="field"><label>ملاحظات اجتماع جديد</label><textarea id="meetNote" placeholder="أجندة أو قرارات…"></textarea><span class="hint">كل الفريق بيشوف اللي بتكتبه هنا — آراء أو ملاحظات شخصية على حد تكتبها برّه المكتب.</span></div>' +
        '<button class="btn btn-primary btn-sm" id="addMeet">+ سجّل اجتماع</button></div>';
    }
    html += '<div class="d-section"><div class="note-box">غرفة الاجتماعات هنا مكان في المقر بس — مفيش ربط بتقويم حقيقي في النسخة دي.</div></div>';
    openDrawer(html);
    var btn = document.getElementById('addMeet');
    if (btn) btn.onclick = function () {
      var v = (document.getElementById('meetNote').value || '').trim();
      if (!v) { C.toast('اكتب حاجة الأول'); return; }
      var nm = { id: C.uid('m'), title: v.slice(0, 60), at: new Date().toISOString(), notes: v, sample: true };
      C.state.meetings.push(nm);
      OfficeStore.upsert('meetings', nm, 'اجتماع جديد: ' + v.slice(0, 40)); C.toast('اتسجل'); meetingPanel();
    };
  }

  function boardPanel() {
    var t = C.visibleTasks();
    var html = '<div class="d-head"><span class="d-avatar" style="background:#ff4d9d">▤</span>' +
      '<div><h3>لوحة المهام</h3><p>Task board · كل الفريق</p></div></div>';
    html += '<div class="d-chips">' + C.STATUS_ORDER.map(function (k) {
      var n = t.filter(function (x) { return x.status === k; }).length;
      return '<span class="chip" style="border-color:' + C.STATUS[k].color + '55;color:' + C.STATUS[k].color + '">' + esc(C.STATUS[k].ar) + ' ' + n + '</span>';
    }).join('') + '</div>';
    C.STATUS_ORDER.forEach(function (k) {
      var list = t.filter(function (x) { return x.status === k; });
      if (!list.length) return;
      html += '<div class="d-section"><h4>' + esc(C.STATUS[k].ar) + ' (' + list.length + ')</h4>' + list.map(taskLine).join('') + '</div>';
    });
    html += '<div class="d-actions"><button class="btn btn-primary" onclick="window.OfficeUI.go(\'tasks\')">افتح لوحة المهام كاملة</button></div>';
    openDrawer(html);
  }

  window.OfficePanels = {
    openDrawer: openDrawer, closeDrawer: closeDrawer,
    person: personPanel, dept: deptPanel, task: taskPanel,
    reception: receptionPanel, meeting: meetingPanel, board: boardPanel
  };
})();
