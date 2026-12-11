/* ZAYRO CLIPS — Virtual Office · forms */
(function () {
  'use strict';
  var C = window.OfficeCore;
  function S() { return C.state; }
  function esc(s) { return C.esc(s); }
  function val(id) { var el = document.getElementById(id); return el ? el.value : ''; }

  function afterChange(msg, refresh) {
    C.save();
    if (refresh && window.OfficePanels) window.OfficePanels.closeDrawer();
    C.toast(msg || 'اتحفظ');
  }

  /* ---------- person ---------- */
  function personForm(id) {
    var p = id ? C.person(id) : null;
    var isNew = !p;
    var body =
      '<div class="field"><label>الاسم / Name</label><input id="f_name" value="' + esc(p ? p.name : '') + '" placeholder="اسم العضو"></div>' +
      '<div class="field"><label>المسمى / Title</label><input id="f_title" value="' + esc(p ? p.title : '') + '" placeholder="مثال: مراجعة الجودة / QA"></div>' +
      '<div class="row2"><div class="field"><label>القسم / Department</label><select id="f_dept">' + C.deptOptions(p ? p.dept : S().departments[0].id) + '</select></div>' +
      '<div class="field"><label>النوع / Type</label><select id="f_type">' +
        ['real', 'virtual', 'ai', 'owner'].map(function (t) {
          return '<option value="' + t + '"' + (p && p.type === t ? ' selected' : '') + '>' + esc(C.TYPE_LABEL[t].ar) + '</option>';
        }).join('') + '</select><span class="hint">حساب حقيقي = عنده حساب بيدخل بيه. شخصية افتراضية = دور للعرض. مساعد AI = وكيل شغال فعلاً.</span></div></div>' +
      '<div class="field"><label>المسؤوليات / Responsibilities <span class="muted">(سطر لكل واحدة)</span></label><textarea id="f_resp" placeholder="مسؤولية 1&#10;مسؤولية 2">' + esc(p ? (p.resp || []).join('\n') : '') + '</textarea></div>' +
      '<div class="row2"><div class="field"><label>بيسلّم إيه / Delivers</label><input id="f_delivers" value="' + esc(p && p.delivers ? p.delivers.what : '') + '"></div>' +
      '<div class="field"><label>لمين / To</label><input id="f_to" value="' + esc(p && p.delivers ? p.delivers.to : '') + '"></div></div>' +
      '<div class="field"><label>التوفر / Availability <span class="muted">(يدوي)</span></label><select id="f_avail">' +
        Object.keys(C.AVAIL).map(function (k) {
          return '<option value="' + k + '"' + (p && p.availability === k ? ' selected' : (isNew && k === 'available' ? ' selected' : '')) + '>' + esc(C.AVAIL[k].ar) + ' / ' + esc(C.AVAIL[k].en) + '</option>';
        }).join('') + '</select></div>';

    C.openModal(isNew ? 'عضو فريق جديد / New member' : 'تعديل عضو / Edit member', body,
      '<button class="btn btn-primary" id="f_save">حفظ / Save</button><button class="btn btn-ghost" id="f_cancel">إلغاء</button>');

    document.getElementById('f_cancel').onclick = C.closeModal;
    document.getElementById('f_save').onclick = function () {
      var name = val('f_name').trim();
      if (!name) { C.toast('الاسم مطلوب'); return; }
      var data = {
        name: name,
        title: val('f_title').trim() || 'بدون مسمى',
        dept: val('f_dept'),
        type: val('f_type'),
        availability: val('f_avail'),
        resp: val('f_resp').split('\n').map(function (x) { return x.trim(); }).filter(Boolean),
        delivers: { what: val('f_delivers').trim(), to: val('f_to').trim() },
        sample: false
      };
      if (isNew) {
        data.id = C.uid('p');
        data.color = C.deptColor(data.dept);
        data.lastUpdate = 'اتضاف ' + C.fmtDate(C.todayISO());
        S().people.push(data);
        OfficeStore.upsert('people', data, 'عضو جديد: ' + data.name + ' — ' + data.title);
      } else {
        Object.keys(data).forEach(function (k) { p[k] = data[k]; });
        OfficeStore.upsert('people', Object.assign({}, p, data), 'تعديل عضو: ' + p.name);
      }
      C.closeModal();
      afterChange(isNew ? 'العضو اتضاف' : 'التعديل اتحفظ', true);
    };
  }

  /* ---------- department ---------- */
  function deptForm(id) {
    var d = id ? C.dept(id) : null;
    var isNew = !d;
    var body =
      '<div class="field"><label>اسم القسم / Name</label><input id="d_name" value="' + esc(d ? d.name : '') + '"></div>' +
      '<div class="field"><label>بالإنجليزي / English</label><input id="d_en" value="' + esc(d ? d.nameEn : '') + '"></div>' +
      '<div class="field"><label>اللون / Color</label><input id="d_color" type="color" value="' + esc(d ? d.color : '#68e4ed') + '" style="height:40px;padding:4px"></div>' +
      (isNew ? '' : '<div class="note-box">لو حذفت القسم، الأعضاء والمهام بتاعته بيفضلوا بدون قسم.</div>');
    C.openModal(isNew ? 'قسم جديد / New department' : 'تعديل قسم / Edit department', body,
      '<button class="btn btn-primary" id="d_save">حفظ / Save</button><button class="btn btn-ghost" id="d_cancel">إلغاء</button>');
    document.getElementById('d_cancel').onclick = C.closeModal;
    document.getElementById('d_save').onclick = function () {
      var name = val('d_name').trim();
      if (!name) { C.toast('اسم القسم مطلوب'); return; }
      if (isNew) {
        var nd = { id: C.uid('d'), name: name, nameEn: val('d_en').trim() || name, color: val('d_color') };
        S().departments.push(nd);
        OfficeStore.upsert('departments', nd, 'قسم جديد: ' + name);
      } else {
        d.name = name; d.nameEn = val('d_en').trim() || name; d.color = val('d_color');
        OfficeStore.upsert('departments', d, 'تعديل قسم: ' + name);
      }
      C.closeModal();
      afterChange('القسم اتحفظ', true);
    };
  }

  /* ---------- project ---------- */
  function projectForm() {
    var body = '<div class="field"><label>اسم المشروع / Project</label><input id="pr_name"></div>' +
      '<div class="field"><label>بالإنجليزي / English</label><input id="pr_en"></div>';
    C.openModal('مشروع جديد / New project', body,
      '<button class="btn btn-primary" id="pr_save">حفظ / Save</button><button class="btn btn-ghost" id="pr_cancel">إلغاء</button>');
    document.getElementById('pr_cancel').onclick = C.closeModal;
    document.getElementById('pr_save').onclick = function () {
      var n = val('pr_name').trim();
      if (!n) { C.toast('اسم المشروع مطلوب'); return; }
      var np = { id: C.uid('pr'), name: n, nameEn: val('pr_en').trim() || n };
      S().projects.push(np);
      C.closeModal(); OfficeStore.upsert('projects', np, 'مشروع جديد: ' + n); afterChange('المشروع اتضاف', true);
    };
  }

  /* ---------- task ---------- */
  function taskForm(id, prefill) {
    var t = id ? C.task(id) : null;
    var isNew = !t;
    var f = prefill || {};
    var deptSel = t ? t.dept : (f.dept || S().departments[0].id);
    var body =
      '<div class="field"><label>عنوان المهمة / Title</label><input id="t_title" value="' + esc(t ? t.title : '') + '" placeholder="مثال: تدقيق صفحة القوايم"></div>' +
      '<div class="row2"><div class="field"><label>المشروع / Project</label><select id="t_project">' + C.projectOptions(t ? t.project : S().projects[0].id) + '</select></div>' +
      '<div class="field"><label>القسم / Department</label><select id="t_dept">' + C.deptOptions(deptSel) + '</select></div></div>' +
      '<div class="row2"><div class="field"><label>المسؤول عن التسليم / Owner</label><select id="t_owner">' + C.personOptions(t ? t.owner : (f.owner || ''), null) + '</select><span class="hint">مسؤول واحد بس عن التسليم.</span></div>' +
      '<div class="field"><label>الموعد / Due</label><input id="t_due" type="date" value="' + esc(t ? (t.due || '') : (f.due || C.todayISO())) + '"></div></div>' +
      '<div class="row2"><div class="field"><label>الحالة / Status</label><select id="t_status">' + C.statusOptions(t ? t.status : 'new') + '</select></div>' +
      '<div class="field"><label>المخرج المطلوب / Required output</label><input id="t_output" value="' + esc(t ? t.output : '') + '" placeholder="إيه اللي بيتسلّم بالظبط"><span class="hint">كل الفريق بيشوف اللي بتكتبه هنا — آراء أو ملاحظات شخصية على حد تكتبها برّه المكتب.</span></div></div>';
    C.openModal(isNew ? 'مهمة جديدة / New task' : 'تعديل مهمة / Edit task', body,
      '<button class="btn btn-primary" id="t_save">حفظ / Save</button><button class="btn btn-ghost" id="t_cancel">إلغاء</button>');

    document.getElementById('t_cancel').onclick = C.closeModal;
    document.getElementById('t_save').onclick = function () {
      var title = val('t_title').trim();
      if (!title) { C.toast('عنوان المهمة مطلوب'); return; }
      var owner = val('t_owner');
      if (!owner) { C.toast('اختار مسؤول عن التسليم'); return; }
      var data = {
        title: title, project: val('t_project'), dept: val('t_dept'), owner: owner,
        due: val('t_due'), status: val('t_status'), output: val('t_output').trim()
      };
      if (isNew) {
        data.id = C.uid('t');
        data.sample = false;
        data.createdAt = new Date().toISOString();
        data.history = [{ at: data.createdAt, from: data.dept, to: data.dept, by: data.owner, what: 'اتعملت المهمة', next: data.owner }];
        S().tasks.push(data);
        OfficeStore.upsert('tasks', data, 'مهمة جديدة: ' + data.title + ' → ' + C.personName(data.owner));
      } else {
        var prevStatus = t.status;
        Object.keys(data).forEach(function (k) { t[k] = data[k]; });
        if (prevStatus !== data.status) {
          t.history.push({ at: new Date().toISOString(), from: t.dept, to: t.dept, by: t.owner, what: 'تغيّر الحالة: ' + C.STATUS[prevStatus].ar + ' ← ' + C.STATUS[data.status].ar, next: t.owner });
        }
        OfficeStore.upsert('tasks', t, 'تعديل مهمة: ' + t.title);
      }
      C.closeModal();
      afterChange(isNew ? 'المهمة اتضافت' : 'التعديل اتحفظ', true);
    };
  }

  /* ---------- handoff ---------- */
  function handoff(taskId) {
    var t = C.task(taskId);
    if (!t) return;
    var others = S().departments.filter(function (d) { return d.id !== t.dept; });
    var body =
      '<div class="note-box" style="margin-bottom:10px"><b>' + esc(t.title) + '</b><br>دلوقتي في: ' + esc(C.deptName(t.dept)) + ' · المسؤول: ' + esc(C.personName(t.owner)) + '</div>' +
      '<div class="field"><label>لقسم / To department</label><select id="h_dept">' +
        others.map(function (d) { return '<option value="' + esc(d.id) + '">' + esc(d.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>اتسلّم إيه / What was delivered</label><textarea id="h_what" placeholder="مثال: قايمة العيوب بالأسماء ولينك كل صفحة"></textarea></div>' +
      '<div class="field"><label>الخطوة الجاية على مين / Next step owner</label><select id="h_next">' + C.personOptions('', null) + '</select></div>' +
      '<div class="field"><label>ملاحظة / Note</label><input id="h_note" placeholder="اختياري"></div>';
    C.openModal('تسليم لقسم تاني / Hand off', body,
      '<button class="btn btn-primary" id="h_save">سلّم / Hand off</button><button class="btn btn-ghost" id="h_cancel">إلغاء</button>');
    document.getElementById('h_cancel').onclick = C.closeModal;
    document.getElementById('h_save').onclick = function () {
      var to = val('h_dept');
      var what = val('h_what').trim();
      if (!what) { C.toast('اكتب إيه اللي اتسلّم'); return; }
      var next = val('h_next') || t.owner;
      var fromDept = t.dept;
      t.dept = to;
      /* owner مبيتغيّرش عند التسليم — بنسجّل history ونحدّث next بس */
      if (t.status === 'new') t.status = 'doing';
      t.history.push({ at: new Date().toISOString(), from: fromDept, to: to, by: next, what: what + (val('h_note').trim() ? ' — ' + val('h_note').trim() : ''), next: next });
      C.log(t.title + ': تسليم من ' + C.deptName(fromDept) + ' لـ ' + C.deptName(to));
      C.closeModal();
      afterChange('التسليم اتسجل');
      window.OfficePanels.task(t.id);
    };
  }

  /* ---------- lead ---------- */
  function leadForm(id) {
    var l = id ? S().leads.filter(function (x) { return x.id === id; })[0] : null;
    var isNew = !l;
    var stages = ['أول تواصل', 'عرض مرسل', 'تفاوض', 'اتقفل — كسبنا', 'اتقفل — خسرنا'];
    var body =
      '<div class="field"><label>اسم العميل / Lead</label><input id="l_name" value="' + esc(l ? l.name : '') + '"></div>' +
      '<div class="row2"><div class="field"><label>المرحلة / Stage</label><select id="l_stage">' +
        stages.map(function (s) { return '<option' + (l && l.stage === s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>آخر تواصل / Last contact</label><input id="l_last" type="date" value="' + esc(l ? (l.lastContact || '') : C.todayISO()) + '"></div></div>' +
      '<div class="row2"><div class="field"><label>الإجراء التالي / Next action</label><input id="l_next" value="' + esc(l ? l.nextAction : '') + '"></div>' +
      '<div class="field"><label>موعده / Next date</label><input id="l_date" type="date" value="' + esc(l ? (l.nextDate || '') : '') + '"></div></div>' +
      '<div class="field"><label>المسؤول / Owner</label><select id="l_owner">' + C.personOptions(l ? l.owner : 'p-shaer', null) + '</select></div>';
    C.openModal(isNew ? 'عميل محتمل جديد / New lead' : 'تعديل عميل / Edit lead', body,
      '<button class="btn btn-primary" id="l_save">حفظ / Save</button><button class="btn btn-ghost" id="l_cancel">إلغاء</button>');
    document.getElementById('l_cancel').onclick = C.closeModal;
    document.getElementById('l_save').onclick = function () {
      var name = val('l_name').trim();
      if (!name) { C.toast('اسم العميل مطلوب'); return; }
      var data = { name: name, stage: val('l_stage'), lastContact: val('l_last'), nextAction: val('l_next').trim(), nextDate: val('l_date'), owner: val('l_owner') };
      if (isNew) {
        data.id = C.uid('l'); data.sample = false;
        S().leads.push(data);
      } else {
        Object.keys(data).forEach(function (k) { l[k] = data[k]; });
      }
      C.closeModal(); C.log('عميل محتمل: ' + name); afterChange('اتحفظ', true);
    };
  }

  window.OfficeForms = {
    person: personForm, dept: deptForm, project: projectForm,
    task: taskForm, handoff: handoff, lead: leadForm
  };
})();
