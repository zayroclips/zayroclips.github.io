#!/usr/bin/env node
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
   --check   ميعملش كتابة: بيطبع عمر كل ملف بيانات ويخرج بكود 1 لو أي ملف أقدم من حده.

   الباسورد: OFFICE_PASS أو ملف الفولت (OFFICE_PASS_FILE).
*/
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const PASS_FILE = process.env.OFFICE_PASS_FILE || '/home/sandbox/.vault/zayroclips-github-io-office-72c7a4/password';
const pw = process.env.OFFICE_PASS || fs.readFileSync(PASS_FILE, 'utf8').trim();

const arg = (name) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : null; };
const check = process.argv.includes('--check');
const todosPath = arg('--todos') || (fs.existsSync('data/todos_export.json') ? 'data/todos_export.json' : null);
const reportsPath = arg('--reports') || (fs.existsSync('data/reports_src.json') ? 'data/reports_src.json' : null);

const outer = fs.readFileSync('office/index.html', 'utf8');
const SALT = Buffer.from(/SALT=B\("([^"]+)"\)/.exec(outer)[1], 'base64');
const ITER = Number(/ITER=(\d+)/.exec(outer)[1]);
const outerKey = crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256');

function decrypt(file) {
  const env = JSON.parse(fs.readFileSync(file, 'utf8'));
  const key = (env.salt && env.iter)
    ? crypto.pbkdf2Sync(pw, Buffer.from(env.salt, 'base64'), env.iter, 32, 'sha256')
    : outerKey;
  const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(env.iv, 'base64'));
  const ct = Buffer.from(env.ct, 'base64');
  d.setAuthTag(ct.subarray(ct.length - 16));
  return Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
}
function encryptTo(file, payload) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', outerKey, iv);
  const ct = Buffer.concat([c.update(Buffer.from(JSON.stringify(payload), 'utf8')), c.final(), c.getAuthTag()]);
  fs.writeFileSync(file + '.tmp', JSON.stringify({ iv: iv.toString('base64'), ct: ct.toString('base64') }));
  fs.renameSync(file + '.tmp', file);
}
const ageHours = (iso) => { const t = Date.parse(iso); return Number.isFinite(t) ? Math.round((Date.now() - t) / 36e5) : null; };

/* ---------- فحص الطزاجة ---------- */
if (check) {
  const rows = [];
  const read = (file, limit) => {
    try {
      const j = JSON.parse(decrypt(file).toString('utf8'));
      const stamp = j.updated_at || j.updatedAt || null;
      const age = stamp ? ageHours(stamp) : null;
      const detail = file.includes('tasks-live') ? `${(j.todos || []).length} مهمة`
        : file.includes('reports') ? `أحدث تقرير ${(j.daily && j.daily[0] && j.daily[0].date) || '—'}`
        : `${(j.events || []).length} حدث`;
      rows.push({ file, stamp, age, limit, detail, stale: age === null || age > limit });
    } catch (e) { rows.push({ file, stamp: null, age: null, limit, detail: 'مش مقروء: ' + e.message, stale: true }); }
  };
  /* الحد 24 ساعة زي التصدير نفسه: التصدير اليومي 8م، فأي حاجة أقدم من يوم كامل
     معناها تصدير فات، مش مجرد إن النهاردة لسه ماوصلش 8م. الحد 12 كان بيولّع
     أحمر كل يوم من 8 الصبح لـ8 بالليل من غير ما يكون فيه غلط. */
  read('office/tasks-live.enc', 24);
  read('office/reports.enc', 24);
  read('office/live.enc', 24);
  rows.forEach((r) => console.log(`${r.stale ? 'STALE' : 'ok   '} ${r.file.padEnd(22)} عمر ${String(r.age).padStart(4)}س (الحد ${r.limit}س) · ${r.detail}`));
  if (rows.some((r) => r.stale)) { console.error('فيه ملفات بيانات قديمة — شغّل التصدير.'); process.exit(1); }
  process.exit(0);
}

/* ---------- المهام ---------- */
let wrote = [];
let feedTodos = null;
if (todosPath) {
  const raw = JSON.parse(fs.readFileSync(todosPath, 'utf8'));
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
    const title = String(t.title || '').trim();
    /* نظام المهام عنده تلات ملاك: user وagent وworld. الـworld كان بيترفض
       والتصدير كله يقع عشانه — world معناه شغل في الدنيا مش مستني المالك. */
    const owner = t.owner === 'user' ? 'user' : t.owner === 'agent' ? 'agent' : t.owner === 'world' ? 'world' : null;
    if (!title || !owner) { bad.push(JSON.stringify(t).slice(0, 80)); return null; }
    const section = String(t.section || sectionByTitle.get(title) || 'عام').trim();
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
    const m = map.todos[t.title] || map.defaults;
    const boardTitle = aliasBack.get(t.title);
    const newTitle = retitle[t.title] || '';
    const isGoal = goalTitles.has(t.title);
    const old = byTitle.get(t.title) || (newTitle ? byTitle.get(newTitle) : null) || (boardTitle ? byTitle.get(boardTitle) : null);
    if (old) {
      byTitle.delete(old.title);
      kept++;
      out.push({ ...old, title: newTitle || old.title, todoTitle: t.title, dept: m.dept, owner: m.owner, project: m.project, goal: isGoal || undefined,
        status: old.status === 'done' ? 'done' : (old.status || 'doing'),
        rev: (old.rev || 1) + 1, updated_at: now });
    } else {
      created++;
      out.push({ id: 'lt-' + nextId++, title: newTitle || t.title, todoTitle: t.title, project: m.project, dept: m.dept, goal: isGoal || undefined,
        owner: m.owner, ownerLabel: '', due: null, status: 'doing', doneAt: null, output: '',
        sample: false, createdAt: now, history: [], rev: 1, updated_at: now });
    }
  }
  /* مهام الأقسام اللي مالهاش بنود في قائمة المهام (extras في الخريطة) — بتفضل على اللوحة */
  const extras = Array.isArray(map.extras) ? map.extras : [];
  const extraIds = new Set(extras.map((e) => e.id));
  for (const e of extras) {
    const cur = (db.tasks || []).filter((t) => t.id === e.id)[0];
    const merged = cur
      ? { ...cur, title: e.title, dept: e.dept, owner: e.owner, project: e.project, rev: (cur.rev || 1) + 1, updated_at: now }
      : { id: e.id, title: e.title, todoTitle: e.title, project: e.project, dept: e.dept, owner: e.owner,
          ownerLabel: '', due: null, status: 'doing', doneAt: null, output: '', sample: false, createdAt: now, history: [], rev: 1, updated_at: now };
    out.push(merged);
    byTitle.delete(e.title);
  }
  for (const [, old] of byTitle) {
    if (old.status === 'done' || extraIds.has(old.id)) { out.push(old); continue; }
    closed++;
    out.push({ ...old, status: 'done', doneAt: now, rev: (old.rev || 1) + 1, updated_at: now,
      output: [old.output, 'اتقفلت في تصدير ' + now.slice(0, 10) + ' — مش موجودة في قائمة المهام المفتوحة'].filter(Boolean).join(' · ') });
  }
  /* مفيش مسؤول مش موجود في الفريق: أي owner مش من الأعضاء الحاليين بيبقى غير مُسنَد.
     (موظف اتلغى أو اتشال — المهام بتفضل ظاهرة تحت «غير مُسنَد» لحد ما حد ياخدها.) */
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
}

/* ---------- التقارير ---------- */
if (reportsPath) {
  if (!fs.existsSync(reportsPath)) throw new Error('مصدر التقارير مش موجود: ' + reportsPath);
  execFileSync(process.execPath, ['scripts/office-reports.mjs', '--file', reportsPath], { stdio: 'inherit', env: process.env });
  wrote.push({ file: 'office/reports.enc', from: reportsPath });
}

if (!wrote.length) {
  console.error('مفيش مصدر اتحدد. استخدم --todos و/أو --reports، أو --check لفحص الطزاجة.');
  process.exit(2);
}
console.log(JSON.stringify({ ok: true, wrote }, null, 1));
