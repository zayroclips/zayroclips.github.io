#!/usr/bin/env node
import { detIv } from './office-src-codec.mjs';
/* office-export — خط التصدير الواحد لبيانات المكتب المشفّرة.

   بياخد مصدر واحد لكل نوع بيانات، ويتحقق منه، ويكتب ملفات .enc اللي المكتب
   بيقراها بعد الدخول. لو المصدر ناقص أو قديم، بيرفض ويكتب السبب — مش بيكتب
   صفر ولا بيسيب رقم قديم يعدّي.

   الاستخدام:
     node scripts/office-export.mjs --todos /tmp/todos.json
          node scripts/office-export.mjs --board    # + يولّد لوحة المكتب
     node scripts/office-export.mjs --check

   --todos   ملف تصدير المهام (افتراضي: data/todos_export.json). يقبل شكل `tools todos query --json`
             ({todos:[{title, owner, ...}]}) أو الشكل الصريح
             ({updated_at, todos:[{title, section, owner}]}).
   --board   يولّد لوحة مهام المكتب (office/office-db.enc) من نفس قائمة المهام،
             بالقسم والمسؤول والمشروع من data/office-task-map.json. أي مهمة على
             اللوحة مش موجودة في القائمة بتتقفل (done) — رقم واحد في كل حتة.
   --reports مصدر التقارير (نفس شكل reports_src.json) — بيتبني بـ office-reports.mjs.
   --check   ميعملش كتابة: بيقارن كل ملف بيانات بمصدره (أو بعمره لو مصدره برّه الريبو)
             ويخرج بكود 1 لو فيه ملف محتاج تصدير.

   الباسورد: OFFICE_PASS أو ملف الفولت (OFFICE_PASS_FILE).
*/
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const PASS_FILE = process.env.OFFICE_PASS_FILE || ((process.env.HOME || '/root') + '/.vault/zayroclips-github-io-office-72c7a4/password');
let _pw = null;
function pass() { if (_pw === null) _pw = (process.env.OFFICE_PASS || fs.readFileSync(PASS_FILE, 'utf8')).trim(); return _pw; }

const arg = (name) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : null; };
const check = process.argv.includes('--check');
const explicitTodos = arg('--todos');
const wantsBoard = process.argv.includes('--board');
const wantsReports = process.argv.includes('--reports');
const todosPath = explicitTodos || (fs.existsSync('data/todos_export.json') ? 'data/todos_export.json' : null);
const reportsPath = arg('--reports') || (fs.existsSync('data/reports_src.json') ? 'data/reports_src.json' : null);

const outer = fs.readFileSync('office/index.html', 'utf8');
const SALT = Buffer.from(/SALT=B\("([^"]+)"\)/.exec(outer)[1], 'base64');
const ITER = Number(/ITER=(\d+)/.exec(outer)[1]);
const outerKeyOf = () => crypto.pbkdf2Sync(pass(), SALT, ITER, 32, 'sha256');

function decrypt(file) {
  const env = JSON.parse(fs.readFileSync(file, 'utf8'));
  const key = (env.salt && env.iter)
    ? crypto.pbkdf2Sync(pw, Buffer.from(env.salt, 'base64'), env.iter, 32, 'sha256')
    : outerKeyOf();
  const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(env.iv, 'base64'));
  const ct = Buffer.from(env.ct, 'base64');
  d.setAuthTag(ct.subarray(ct.length - 16));
  return Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
}
/* بوابة الخصوصية: مفيش ملف مشفّر بيتكتب قبل ما النص المفكوك يعدّى الفحص.
   الاسم والإيميل والتليفون ومسار محلى وأى توكن — لو واحد منهم ظهر، التصدير
   بيوقف قبل الكتابة، فالملف القديم بيفضل زي ما هو ومفيش حاجة توصل للحى. */
const LEAK = [
  ['الاسم', /(جرجس|gerges)/i],
  ['إيميل', /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/],
  ['تليفون', /(\+?20\s?1[0-9]{9})|(\b01[0-9]{9}\b)/],
  ['مسار محلى', /\/home\/[A-Za-z0-9._-]+/],
  ['توكن', /(ghp_[A-Za-z0-9]{10,}|github_pat_[A-Za-z0-9_]{10,}|sk-[A-Za-z0-9]{16,}|AKIA[0-9A-Z]{12,}|xox[baprs]-[A-Za-z0-9-]{10,})/]
];
function assertClean(text, file) {
  for (const [kind, re] of LEAK) {
    const m = text.match(re);
    if (m) {
      throw new Error('تسريب ' + kind + ' في ' + file + ': «' + m[0].slice(0, 40) + '» — التصدير وقف، ومفيش ملف اتكتب.');
    }
  }
}
/* العنوان بيتكتب من الأصل من غير اسم المالك: الاستبدال هنا قبل أى تشفير،
   مش تصليح بعد ما الاسم دخل. */
const scrubName = (v) => String(v == null ? '' : v).replace(/(جرجس|gerges)/gi, 'المالك');

function encryptTo(file, payload) {
  assertClean(JSON.stringify(payload), file);
  /* لو المحتوى هو هو، منكتبش: كل كتابة بتولّد blob جديد في تاريخ الريبو بحجم ميجا،
     والفرق الوحيد كان الـiv. المقارنة على النص المفكوك مش على البايتات. */
  try {
    if (decrypt(file).toString('utf8') === JSON.stringify(payload)) { console.log('من غير تغيير: ' + file); return; }
  } catch (e) { /* ملف جديد أو مفتاح مختلف — نكتب عادي */ }
  const iv = detIv(outerKeyOf(), Buffer.from(JSON.stringify(payload), 'utf8'));
  const c = crypto.createCipheriv('aes-256-gcm', outerKeyOf(), iv);
  const ct = Buffer.concat([c.update(Buffer.from(JSON.stringify(payload), 'utf8')), c.final(), c.getAuthTag()]);
  fs.writeFileSync(file + '.tmp', JSON.stringify({ iv: iv.toString('base64'), ct: ct.toString('base64') }));
  fs.renameSync(file + '.tmp', file);
}
const ageHours = (iso) => { const t = Date.parse(iso); return Number.isFinite(t) ? Math.round((Date.now() - t) / 36e5) : null; };

/* ---------- فحص الطزاجة (من غير باسكود) ---------- */
/* القاعدة: الملف «قديم» لما **مصدره اتغيّر بعده** — مش لما الكوميت بقاله يوم.
   العمر لوحده بيكدب: تقرير مصدره ما اتغيّرش بيطلع STALE كل يوم وهو سليم،
   والإنذار الكداب بيلوّد عادة إن الناس تعدّي الإنذار الحقيقي.
   الملفات اللي مصدرها جوه الريبو بتتقارن بتاريخ المصدر.
   الملفات اللي مصدرها خارجي (قائمة المهام الحية من نظام المهام) ملهاش مصدر في
   الريبو نقارن بيه من غير سر، فبتفضل على قاعدة العمر — وهي فعلاً بتقيس «التصدير
   اليومي جرى ولا لأ». */
if (check) {
  const RAW = process.env.CHECK_MAX_AGE_H === undefined || process.env.CHECK_MAX_AGE_H === '' ? '24' : process.env.CHECK_MAX_AGE_H;
  const MAX = Number(RAW);
  /* لو الحد مش رقم، الفحص كله بيبقى كدب (المقارنة مع NaN دايمًا false) — بنفشل بصوت عالي. */
  if (!Number.isFinite(MAX)) { console.error('CHECK_MAX_AGE_H مش رقم: ' + JSON.stringify(RAW)); process.exit(2); }
  const lastCommit = (file) => {
    try {
      const iso = execFileSync('git', ['log', '-1', '--format=%cI', '--', file], { encoding: 'utf8' }).trim();
      return iso ? Date.parse(iso) : null;
    } catch (e) { return null; }
  };
  const rows = [];
  const tracked = (file) => { try { execFileSync('git', ['ls-files', '--error-unmatch', file], { stdio: 'ignore' }); return true; } catch (e) { return false; } };
  /* مصدر داخل الريبو: قديم = المصدر اتعدّل بعد آخر تصدير للملف.
     لو المصدر مش متتبّع (بقصد، الخصوصية) مفيش تاريخ نقارن بيه — بنقولها صريحة بدل ما نطلع إنذار كداب. */
  const bySource = (file, src) => {
    if (!tracked(src)) { rows.push({ file, stale: false, why: 'المصدر ' + src + ' مش متتبّع في الريبو (بقصد) — مش بيتفحص' }); return; }
    const ft = lastCommit(file), st = lastCommit(src);
    if (ft === null || st === null) {
      rows.push({ file, stale: true, why: 'مفيش تاريخ في git للملف أو مصدره (' + src + ')' });
      return;
    }
    rows.push({ file, stale: st > ft, why: st > ft ? 'المصدر ' + src + ' اتغيّر بعد آخر تصدير' : 'مطابق لمصدره ' + src });
  };
  /* مصدر خارجي: مفيش مصدر في الريبو — بنقيس عمر التصدير نفسه. */
  const byAge = (file) => {
    const t = lastCommit(file);
    const age = t ? Math.round((Date.now() - t) / 36e5) : null;
    rows.push({ file, stale: age === null || age > MAX, why: age === null ? 'مفيش تاريخ في git' : 'آخر تصدير ' + age + 'س (الحد ' + MAX + 'س)' });
  };
  bySource('office/reports.enc', 'data/reports_src.json');
  /* office-db.enc (لوحة الكانبان) مالهاش مصدر جوه الريبو: بتتحدّث بسكربتات office-db-*
     لما اللوحة نفسها تتغيّر. مقارنتها بـtasks-live.enc أو بعمرها اليومي = إنذار كداب كل يوم،
     فمش داخلة في الفحص. */
  byAge('office/tasks-live.enc');
  byAge('office/live.enc');
  rows.forEach((r) => console.log((r.stale ? 'STALE' : 'ok   ') + ' ' + r.file.padEnd(22) + ' · ' + r.why));
  if (rows.some((r) => r.stale)) { console.error('فيه ملفات بيانات محتاجة تصدير — شغّل التصدير.'); process.exit(1); }
  console.log('كل ملفات المكتب طازة.');
  process.exit(0);
}

/* ---------- المهام ---------- */
let wrote = [];
let feedTodos = null;
/* التصدير الضمني من data/todos_export.json بيشتغل بس في الجولة الكاملة (من غير --board و--reports).
   لو حد طلب --reports أو --board بس، ملفات المهام بتتساب زي ما هي — عشان ملف قديم ميرجّعش اللوحة لورا. */
const runTodos = !!todosPath && (!!explicitTodos || (!wantsBoard && !wantsReports));
if (todosPath && !runTodos) console.log('ملفات المهام متلمستش (الطلب --reports/--board بس) — استخدم --todos عشان تحدّثها.');
if (runTodos) {
  const raw = JSON.parse(fs.readFileSync(todosPath, 'utf8'));
  /* حماية: لو الإدخال نفسه قديم، التصدير بيكتب أرقام قديمة على المكتب بهدوء —
     ودي أسوأ من إنه يفشل. بنوقف ونقول السبب، إلا لو حد طلب --allow-stale. */
  const inStamp = raw.updated_at || raw.updatedAt || null;
  const inAgeH = inStamp ? (Date.now() - Date.parse(inStamp)) / 36e5 : NaN;
  const MAX_IN = Number(process.env.TODOS_MAX_AGE_H || 6);
  if (!process.argv.includes('--allow-stale') && Number.isFinite(inAgeH) && inAgeH > MAX_IN) {
    throw new Error('ملف المهام ' + todosPath + ' قديم (' + Math.round(inAgeH) + 'س، الحد ' + MAX_IN + 'س) — وقفت بدل ما أكتب أرقام قديمة على المكتب. حدّث الملف، أو --allow-stale لو متأكد.');
  }
  let list = Array.isArray(raw.todos) ? raw.todos : (Array.isArray(raw) ? raw : null);
  /* مهمات ملغاة بقرار المالك: بتتشال من اللوحة ومش بتتقفل في نظام المهام. */
  const EXCLUDE_TITLES = new Set((() => { try { return JSON.parse(fs.readFileSync('data/office-task-map.json','utf8'))._exclude || []; } catch (e) { return []; } })());
  if (list && EXCLUDE_TITLES.size) { const before = list.length; list = list.filter((t) => !EXCLUDE_TITLES.has(String((t && t.title) || '').trim())); console.log('مستبعد بقرار المالك: ' + (before - list.length)); }
  if (!list || !list.length) throw new Error('ملف المهام فاضي أو مش بالتنسيق المتوقع');

  /* الأقسام بتتحفظ بالعنوان من الملف المنشور، عشان التصدير اليومي ميعيدش تصنيف الشغل. */
  const sectionByTitle = new Map();
  try {
    const old = JSON.parse(decrypt('office/tasks-live.enc').toString('utf8'));
    (old.todos || []).forEach((t) => { if (t.title && t.section) sectionByTitle.set(t.title, t.section.replace(/\s*\/\s*General$/, '')); });
  } catch (e) { /* أول تصدير: مفيش ملف سابق */ }

  const bad = [];
  const todos = list.map((t) => {
    const title = scrubName(String(t.title || '').trim());
    /* نظام المهام عنده تلات ملاك: user وagent وworld. الـworld كان بيترفض
       والتصدير كله يقع عشانه — world معناه شغل في الدنيا مش مستني المالك. */
    const owner = t.owner === 'user' ? 'user' : t.owner === 'agent' ? 'agent' : t.owner === 'world' ? 'world' : null;
    if (!title || !owner) { bad.push(JSON.stringify(t).slice(0, 80)); return null; }
    const section = scrubName(String(t.section || sectionByTitle.get(title) || 'عام').trim());
    return { title, section, status: 'open', needsYou: owner === 'user' };
  }).filter(Boolean);
  if (bad.length) throw new Error('مهام مرفوضة (عنوان أو مسؤول ناقص):\n  ' + bad.join('\n  '));

  feedTodos = todos;
  const updatedAt = raw.updated_at || raw.updatedAt || new Date().toISOString();
  encryptTo('office/tasks-live.enc', { updated_at: updatedAt, todos });

  /* شريط الأنشطة بياخد سطر حقيقي مع كل تصدير، بدل ما يقف عند آخر حدث قديم. */
  try {
    const live = JSON.parse(decrypt('office/live.enc').toString('utf8'));
    const events = (Array.isArray(live.events) ? live.events : []).filter((e) => !(e && e.kind === 'export'));
    const needsYou = todos.filter((t) => t.needsYou).length;
    events.unshift({
      ts: new Date().toISOString(),
      actor: 'عبده',
      kind: 'export',
      text: `تحديث مهام المكتب — ${todos.length} مهمة مفتوحة · ${needsYou} مستنية المالك`,
      ref: '',
      by: 'عبده'
    });
    encryptTo('office/live.enc', { updated_at: new Date().toISOString(), events: events.slice(0, 200) });
    wrote.push({ file: 'office/live.enc', events: Math.min(events.length, 200) });
  } catch (e) { console.error('تحذير: live.enc مش اتحدّث — ' + e.message); }

  const sections = [...new Set(todos.map((t) => t.section))];
  wrote.push({ file: 'office/tasks-live.enc', todos: todos.length, needsYou: todos.filter((t) => t.needsUser || t.needsYou).length, sections });
}

/* ---------- لوحة المكتب ---------- */
if (process.argv.includes('--board')) {
  const map = JSON.parse(fs.readFileSync('data/office-task-map.json', 'utf8'));
  const todos = feedTodos || JSON.parse(decrypt('office/tasks-live.enc').toString('utf8')).todos || [];
  if (!todos.length) throw new Error('مفيش قائمة مهام أتولّد منها اللوحة');
  /* قرار المالك مش شغل: أي مهمة التعيين بتاعها على المالك بتحسب «مستنية المالك»
     في كارت الموافقات. غير كده الكارت بيقول صفر وفيه قرارات مستنية. */
  let needsFromOwner = 0;
  for (const t of todos) {
    const mt = (map.todos || {})[t.title];
    if (mt && mt.owner === 'p-owner' && !t.needsYou) { t.needsYou = true; needsFromOwner++; }
  }
  if (needsFromOwner) {
    const prev = JSON.parse(decrypt('office/tasks-live.enc').toString('utf8'));
    encryptTo('office/tasks-live.enc', { updated_at: prev.updated_at || new Date().toISOString(), todos });
    console.log('مهام المالك اتضافت للموافقات: ' + needsFromOwner);
  }
  const db = JSON.parse(decrypt('office/office-db.enc').toString('utf8'));
  const byTitle = new Map((db.tasks || []).map((t) => [t.title, t]));
  const aliasOf = new Map(Object.entries(map.aliases || {}));      // عنوان البند العربي -> عنوان المهمة
  const aliasBack = new Map([...aliasOf].map(([board, todo]) => [todo, board]));
  const retitle = map.retitle || {};
  const goalTitles = new Set(map.goals || []);
  let nextId = Math.max(0, ...(db.tasks || []).map((t) => Number(String(t.id).replace(/\D/g, '')) || 0)) + 1;
  const now = new Date().toISOString();
  const out = [];
  let created = 0, kept = 0, closed = 0;
  for (const t of todos) {
    /* بند مالوش تعيين في الخريطة مايتحطّش على قسم ومسؤول افتراضيين — ده بيداري
       الشغل غير المتعيّن جوه قسم مش قسمه. بيفضل غير متعيّن وبيظهر كده. */
    const m = map.todos[t.title] || { ...map.defaults, owner: '', ownerLabel: 'غير متعيّن', unassigned: true };
    const boardTitle = aliasBack.get(t.title);
    const newTitle = retitle[t.title] || '';
    const isGoal = goalTitles.has(t.title);
    const old = byTitle.get(t.title) || (newTitle ? byTitle.get(newTitle) : null) || (boardTitle ? byTitle.get(boardTitle) : null);
    if (old) {
      byTitle.delete(old.title);
      kept++;
      out.push({ ...old, title: scrubName(newTitle || old.title), todoTitle: scrubName(t.title), dept: m.dept, owner: m.owner, ownerLabel: m.ownerLabel ?? old.ownerLabel ?? '', unassigned: m.unassigned || undefined, project: m.project, goal: isGoal || undefined,
        /* البند في قائمة المهام المفتوحة، فاللوحة لازم توريه مفتوح. البند اللي
           كان مقفول على اللوحة بيتفتح تاني وبيتكتب في تاريخه ليه — لوحة بتقول
           «خلص» عن شغل لسه مفتوح أسوأ من لوحة ناقصة. */
        status: old.status === 'done' ? 'doing' : (old.status || 'doing'),
        rev: (old.rev || 1) + 1, updated_at: now });
    } else {
      created++;
      out.push({ id: 'lt-' + nextId++, title: scrubName(newTitle || t.title), todoTitle: scrubName(t.title), project: m.project, dept: m.dept, goal: isGoal || undefined,
        owner: m.owner, ownerLabel: m.ownerLabel || '', unassigned: m.unassigned || undefined, due: null, status: 'doing', doneAt: null, output: '',
        sample: false, createdAt: now, history: [], rev: 1, updated_at: now });
    }
  }
  /* مهام الأقسام اللي مالهاش بنود في قائمة المهام (extras في الخريطة) — بتفضل على اللوحة */
  const extras = Array.isArray(map.extras) ? map.extras : [];
  const extraIds = new Set(extras.map((e) => e.id));
  for (const e of extras) {
    const cur = (db.tasks || []).filter((t) => t.id === e.id)[0];
    const merged = cur
      ? { ...cur, title: scrubName(e.title), dept: e.dept, owner: e.owner, project: e.project,
          status: 'done', doneAt: cur.doneAt || now,
          output: [cur.output, 'بند قسم مالوش مقابل في قائمة المهام المفتوحة — بيتعلّم مقفول'].filter(Boolean).join(' · '),
          rev: (cur.rev || 1) + 1, updated_at: now }
      : { id: e.id, title: scrubName(e.title), todoTitle: scrubName(e.title), project: e.project, dept: e.dept, owner: e.owner,
          ownerLabel: '', due: null, status: 'done', doneAt: now, output: 'بند قسم مالوش مقابل في قائمة المهام المفتوحة', sample: false, createdAt: now, history: [], rev: 1, updated_at: now };
    out.push(merged);
    byTitle.delete(e.title);
  }
  for (const [, old] of byTitle) {
    if (old.status === 'done' || extraIds.has(old.id)) { out.push({ ...old, title: scrubName(old.title), todoTitle: scrubName(old.todoTitle) }); continue; }
    closed++;
    out.push({ ...old, title: scrubName(old.title), todoTitle: scrubName(old.todoTitle), status: 'done', doneAt: now, rev: (old.rev || 1) + 1, updated_at: now,
      output: [old.output, 'اتقفلت في تصدير ' + now.slice(0, 10) + ' — مش موجودة في قائمة المهام المفتوحة'].filter(Boolean).join(' · ') });
  }
  /* مفيش مسؤول مش موجود في الفريق: أي owner مش من الأعضاء الحاليين بيبقى غير مُسنَد.
     (موظف اتلغى أو اتشال — المهام بتفضل ظاهرة تحت «غير مُسنَد» لحد ما حد ياخدها.) */
  /* موظف جديد بيتضاف من الخريطة (map.people) — الخريطة هي مصدر التعيين، فلو حد
     من الفريق مش موجود في الداتابيز بيتضاف بدل ما شغله يظهر «غير مُسنَد». */
  for (const p of (Array.isArray(map.people) ? map.people : [])) {
    if (!p || !p.id) continue;
    if (!(db.people || []).some((x) => x && x.id === p.id)) (db.people = db.people || []).push({ id: p.id, name: p.name || p.id });
  }
  const aliveIds = new Set((db.people || []).map((x) => x && x.id).filter(Boolean));
  let unassignedCount = 0;
  out.forEach((t) => { if (t && t.owner && !aliveIds.has(t.owner)) { t.owner = ''; t.ownerLabel = ''; unassignedCount++; } });
  db.tasks = out;
  db.updated_at = now;

  /* بانل «آخر الأنشطة» بيقرا من activity جوه الداتابيز — بنملاها من نفس فيد الأنشطة
     اللي الشريط بيقرا منه، من غير تكرار (مفتاح التسجيل: الوقت + النص). */
  try {
    const live = JSON.parse(decrypt('office/live.enc').toString('utf8'));
    /* الرقم في سطر التصدير لازم يكون رقم اللوحة نفسه (بعد الـextras)، مش عدد قائمة المهام. */
    const boardOpen = out.filter((t) => t.status !== 'done').length;
    const boardNeeds = todos.filter((t) => t.needsYou && !goalTitles.has(t.title)).length;
    (live.events || []).forEach((ev) => { if (ev && ev.kind === 'export') ev.text = `تحديث مهام المكتب — ${boardOpen} مهمة مفتوحة · ${boardNeeds} مستنية المالك`; });
    encryptTo('office/live.enc', { updated_at: live.updated_at || new Date().toISOString(), events: (live.events || []).slice(0, 200) });
    db.activity = (db.activity || []).filter((a) => !(a && a.kind === 'export'));
    const seen = new Set(db.activity.map((a) => String(a.at) + '|' + String(a.text)));
    const add = (live.events || []).slice(0, 12).filter((e) => e && e.ts && e.text && !seen.has(String(e.ts) + '|' + String(e.text)))
      .map((e) => ({ at: e.ts, text: e.text, by: e.by || e.actor || '', kind: e.kind || 'note' }));
    if (add.length) db.activity = add.concat(db.activity || []).slice(0, 30);
  } catch (e) { console.error('تحذير: activity مش اتملت — ' + e.message); }

  encryptTo('office/office-db.enc', db);
  wrote.push({ file: 'office/office-db.enc', tasks: out.length, open: out.filter((t) => t.status !== 'done').length, created, kept, closed, unassigned: unassignedCount });

  /* البذرة اللي جوه الـinner هي اللي اللوحة بتقرا منها، فلازم تتحدّث هي كمان. */
  execFileSync(process.execPath, ['scripts/office-board-seed.mjs'], { stdio: 'inherit', env: process.env });
  /* بوابة النسخ: أي سكربت محمي موجود في النسختين بيوقف التصدير (نسخة ميتة = فخ). */
  execFileSync(process.execPath, ['scripts/office-guard-check.mjs'], { stdio: 'inherit', env: process.env });
}

/* ---------- التقارير ---------- */
if (reportsPath) {
  if (!fs.existsSync(reportsPath)) throw new Error('مصدر التقارير مش موجود: ' + reportsPath);
  execFileSync(process.execPath, ['scripts/office-reports.mjs', '--file', reportsPath], { stdio: 'inherit', env: process.env });
  wrote.push({ file: 'office/reports.enc', from: reportsPath });
}

/* النسخة الاحتياطية الجوّه الصفحة (window.OFFICE_FALLBACK) بتتحدّث من نفس المصادر.
   من غيرها، لو الملفات المشفّرة ما وصلتش، الصفحة بتعرض أرقام قديمة وكأنها حقيقية. */
if (wrote.length) {
  try {
    execFileSync(process.execPath, ['scripts/office-fallback-sync.mjs'], { stdio: 'inherit', env: process.env });
    wrote.push({ file: 'office/index.html', from: 'office-fallback-sync' });
  } catch (e) { console.error('تحذير: fallback-sync فشل — ' + e.message); }
}

/* ---------- نسخة احتياطية للمصادر (خصوصية + استمرارية) ----------
   المصادر الداخلية مش متتبّعة في الريبو (الريبو عام). لو /tmp اتمسح أو الكلون اتعاد،
   المصدر بيضيع — والتقرير الأسبوعي اللي اتكتب بالإيد يضيع معاه. بنحتفظ بنسخة ٦٠٠
   في /home/sandbox/office-data بعد كل تصدير، وبنرجّعها لو المصدر مش موجود. */
const DATA_HOME = process.env.OFFICE_DATA_HOME || ((process.env.HOME || '/root') + '/office-data');
const SOURCES = ['data/todos_export.json', 'data/reports_src.json', 'data/team-reports.json', 'data/office-task-map.json'];
try {
  if (!fs.existsSync(DATA_HOME)) fs.mkdirSync(DATA_HOME, { recursive: true, mode: 0o700 });
  for (const s of SOURCES) {
    const b = DATA_HOME + '/' + s.split('/').pop();
    if (fs.existsSync(s)) {
      fs.copyFileSync(s, b); try { fs.chmodSync(b, 0o600); } catch (e) {}
    } else if (fs.existsSync(b)) {
      fs.copyFileSync(b, s);
      console.log('المصدر ' + s + ' كان ناقص — اترجّع من النسخة الاحتياطية');
    }
  }
} catch (e) { console.error('تحذير: نسخة المصادر الاحتياطية فشلت — ' + e.message); }

if (!wrote.length) {
  console.error('مفيش مصدر اتحدد. استخدم --todos و/أو --reports، أو --check لفحص الطزاجة.');
  process.exit(2);
}
console.log(JSON.stringify({ ok: true, wrote }, null, 1));
