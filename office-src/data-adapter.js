/* ZAYRO CLIPS — Virtual Office · data-adapter
   جسر بين الشاشات وبين OfficeDB (office-db.js) — نقطة الكتابة الوحيدة.

   مطابق لواجهة OfficeDB الحقيقية:
     OfficeDB.update(mutator, {col, note})
       mutator(draft, act) لازم يرجّع { data: draft, ids: [...], before: [...] }
     الدمج عندهم على rev (رقم) و updated_at (ISO) — مش updatedAt.
     meta/settings بتتدمج لكل مفتاح لو الشكل { value: ... }.

   الواجهة اللي الشاشات بتستخدمها:
     OfficeStore.upsert(entity, rec, note)      إضافة أو تعديل بنفس id (بيزود rev)
     OfficeStore.patch(entity, id, fn, note)    تعديل جزئي لسجل واحد
     OfficeStore.remove(entity, id, note)       حذف سجل
     OfficeStore.log(note)                      سطر في activity باسم صاحبه
     OfficeStore.setSetting(key, value, note)   مفتاح meta/settings بشكل { value, rev, updated_at }
     OfficeStore.prefs() / setPrefs({...})      تفضيلات المستخدم (بره المستند المشترك)
*/
(function () {
  'use strict';

  var STORE_KEY = 'zayro.office.v1';
  var PREFS_KEY = 'zayro.office.prefs.v1';
  var ENTITIES = ['departments', 'people', 'projects', 'tasks', 'leads', 'meetings', 'activity', 'financeEntries', 'decisions', 'businessUnits', 'meta', 'members', 'rules'];
  var APPEND_ONLY = ['activity'];
  /* قرار الإدارة: بيانات حساسة تفضل محلية على الجهاز لحد ما يبقى فيه مسار كتابة محمي.
     leads (أسعار عملاء) و financeEntries (أرقام مالية) مش جزء من الملف المشترك. */
  var LOCAL_ONLY = ['leads', 'financeEntries'];
  var PREF_KEYS = ['role', 'viewMode', 'viewModeW', 'teamMemberId', 'clientProjectId', 'showLeads'];

  var listeners = [];
  var status = 'synced';
  var lastError = '';

  function nowISO() { return new Date().toISOString(); }
  function hasDB() { return !!(window.OfficeDB && typeof window.OfficeDB.update === 'function'); }
  function coreState() { try { return (window.OfficeCore && window.OfficeCore.state) || null; } catch (e) { return null; } }
  function clone(o) { return o ? JSON.parse(JSON.stringify(o)) : o; }
  function setStatus(s, err) {
    status = s;
    lastError = err || '';
    listeners.forEach(function (fn) { try { fn({ type: 'status', status: s, error: lastError }); } catch (e) {} });
  }
  function findIdx(list, id) {
    var i = -1;
    (list || []).forEach(function (r, x) { if (r && r.id === id) i = x; });
    return i;
  }

  /* ---------- هوية الكاتب ---------- */
  /* OfficeDB.actor() بياخد id من meta.ownerName للأسف، فبنبعت صاحب السجل صريح في by
     ونستخدم teamMemberId من التفضيلات لو موجود. */
  function who() {
    var p = prefs();
    if (p.teamMemberId) return p.teamMemberId;
    var st = coreState();
    return (st && st.meta && st.meta.ownerName) || 'owner';
  }
  function roleOf() {
    var p = prefs();
    if (p.role) return p.role;
    var st = coreState();
    return (st && st.settings && st.settings.role) || 'owner';
  }

  /* ---------- تفضيلات المستخدم (مش بتتزامن) ---------- */
  var prefsCache = null;
  function prefs() {
    if (prefsCache) return prefsCache;
    var p = {};
    try { p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {}; } catch (e) { p = {}; }
    prefsCache = p;
    return p;
  }
  function setPrefs(patch) {
    var p = prefs();
    Object.keys(patch || {}).forEach(function (k) { p[k] = patch[k]; });
    prefsCache = p;
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch (e) {}
    return p;
  }
  function migratePrefs(state) {
    if (!state || !state.settings) return;
    var patch = {};
    PREF_KEYS.forEach(function (k) {
      if (state.settings[k] !== undefined && prefs()[k] === undefined) patch[k] = state.settings[k];
    });
    if (Object.keys(patch).length) setPrefs(patch);
  }

  /* ---------- التخزين المحلي (لما OfficeDB مش موجود) ---------- */
  function localDoc() {
    try { var raw = localStorage.getItem(STORE_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function localWrite(doc) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(doc)); return true; } catch (e) { return false; }
  }

  /* ---------- ختم السجل بشكل OfficeDB ---------- */
  function stamp(rec, prev) {
    if (!rec || typeof rec !== 'object') return rec;
    rec.rev = Math.max(Number(rec.rev || 0), Number((prev && prev.rev) || 0)) + 1;
    rec.updated_at = nowISO();
    rec.by = who();
    return rec;
  }

  /* ---------- التنفيذ ---------- */
  function isLocalOnly(entity) { return LOCAL_ONLY.indexOf(entity) > -1; }

  function run(entity, mutator, note, ids) {
    setStatus('saving');
    if (isLocalOnly(entity)) {
      /* كتابة محلية: مفيش مزامنة، ومفيش توكن مطلوب */
      var ldoc = localDoc() || coreState();
      if (!ldoc) { setStatus('error', 'مفيش مستند'); return Promise.reject(new Error('no doc')); }
      try { mutator(ldoc, { id: who(), role: roleOf() }); } catch (e) { setStatus('error', e.message); return Promise.reject(e); }
      var lok = localWrite(ldoc);
      setStatus(lok ? 'synced' : 'error', lok ? '' : 'الحفظ المحلي فشل');
      return lok ? Promise.resolve({ ok: true, local: true }) : Promise.reject(new Error('local save failed'));
    }
    if (hasDB()) {
      var out;
      try {
        out = window.OfficeDB.update(function (draft, act) {
          var before = (draft[entity] || []).filter(function (r) { return ids && ids.indexOf(r.id) > -1; });
          mutator(draft, act);
          return { data: draft, ids: ids || [], before: before };
        }, { col: entity, note: note || '' });
      } catch (e) { setStatus('error', e.message); return Promise.reject(e); }
      return out.then(function (r) { setStatus('synced'); return r; }, function (e) {
        setStatus('error', e && e.message === 'no token' ? 'محتاج توكن الكتابة (OfficeDB.setToken)' : (e && e.message));
        throw e;
      });
    }
    var doc = localDoc() || coreState();
    if (!doc) { setStatus('error', 'مفيش مستند'); return Promise.reject(new Error('no doc')); }
    try { mutator(doc, { id: who(), role: roleOf() }); } catch (e) { setStatus('error', e.message); return Promise.reject(e); }
    var ok = localWrite(doc);
    setStatus(ok ? 'synced' : 'error', ok ? '' : 'الحفظ المحلي فشل');
    return ok ? Promise.resolve({ ok: true }) : Promise.reject(new Error('local save failed'));
  }

  function logIn(draft, note) {
    if (!Array.isArray(draft.activity)) draft.activity = [];
    draft.activity.unshift({ id: 'act-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), at: nowISO(), by: who(), text: String(note) });
    if (draft.activity.length > 500) draft.activity.length = 500;
  }

  var OfficeStore = window.OfficeStore = {
    ENTITIES: ENTITIES,
    APPEND_ONLY: APPEND_ONLY,

    upsert: function (entity, rec, note) {
      if (!rec || !rec.id) return Promise.reject(new Error('upsert: id مطلوب'));
      return run(entity, function (s) {
        if (!Array.isArray(s[entity])) s[entity] = [];
        var i = findIdx(s[entity], rec.id);
        var prev = i > -1 ? s[entity][i] : null;
        var next = stamp(clone(rec), prev);
        if (i > -1) s[entity][i] = next; else s[entity].push(next);
        if (note) logIn(s, note);
      }, note, [rec.id]);
    },

    patch: function (entity, id, fn, note) {
      return run(entity, function (s) {
        var list = s[entity] || [];
        var i = findIdx(list, id);
        if (i < 0) return;
        var prev = list[i];
        fn(prev, s);
        stamp(prev, prev);
        if (note) logIn(s, note);
      }, note, [id]);
    },

    remove: function (entity, id, note) {
      return run(entity, function (s) {
        s[entity] = (s[entity] || []).filter(function (r) { return !r || r.id !== id; });
        logIn(s, note || ('حذف من ' + entity + ': ' + id));
      }, note, [id]);
    },

    log: function (note) {
      if (!note) return Promise.resolve(false);
      return run('activity', function (s) { logIn(s, note); }, note, []);
    },

    /* meta/settings بشكل OfficeDB: { value, rev, updated_at } لكل مفتاح */
    setSetting: function (key, value, note, group) {
      var grp = group || 'settings';
      return run(grp, function (s) {
        s[grp] = s[grp] || {};
        var cur = s[grp][key];
        var prevRev = cur && typeof cur === 'object' && 'value' in cur ? Number(cur.rev || 0) : 0;
        s[grp][key] = { value: value, rev: prevRev + 1, updated_at: nowISO(), by: who() };
        if (note) logIn(s, note);
      }, note, []);
    },

    save: function () {
      /* توافق مؤقت مع C.save() القديمة — مالهاش لازمة لما OfficeDB موجود */
      if (hasDB()) return Promise.resolve(true);
      var doc = coreState();
      if (!doc) return Promise.resolve(false);
      return Promise.resolve(localWrite(doc));
    },

    prefs: prefs,
    setPrefs: setPrefs,
    migratePrefs: migratePrefs,
    status: function () { return status; },
    error: function () { return lastError; },
    isLocalOnly: isLocalOnly,
    /* نص جاهز تعرضه الواجهة جنب أي حقل محلي */
    localNotice: function (entity) {
      return isLocalOnly(entity)
        ? 'محلي على الجهاز ده — مش بيتزامن مع باقي الفريق'
        : '';
    },
    subscribe: function (fn) {
      if (typeof fn !== 'function') return function () {};
      listeners.push(fn);
      return function () { listeners = listeners.filter(function (f) { return f !== fn; }); };
    }
  };

  window.addEventListener('online', function () { setStatus('synced'); });
  window.addEventListener('offline', function () { setStatus('offline'); });
})();
