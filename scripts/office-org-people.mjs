#!/usr/bin/env node
/* office-org-people — يملّي الأقسام الفاضية بموظفين ومساعدين، ويحط سطر شغل تحت كل قسم.

   ليه: أربع أقسام (الترجمة، التصميم، التسويق، إنتاج الفيديو) كانوا بيطلعوا فاضيين
   على الداشبورد مكتوب فيهم «مفيش حد على القسم ده». المالك طلب موظفين فيهم والإدارة
   تبقى متفرغة.

   اللي بيعمله:
   1) يضيف الناس الجديدة في OFFICE_SEED (نور، رامي، هالة، وكيل الرفع) ويربط
      رفعت وسبيد بقسم إنتاج الفيديو (سبيد كمان في الإنتاج والمحتوى — مش بينقل).
   2) يحط desc/descEn لكل قسم — سطر واحد يقول القسم بيعمل إيه.
   3) يغيّر حالة القسم الفاضي من «مفيش حد على القسم ده» لـ«تحت التأسيس».
   4) يحوّل تحديث البيانات على المتصفح من استبدال لدمج بالإضافة بس (add-only)
      عشان أجهزة قديمة تاخد الناس الجديدة من غير ما تمسح أي حد اتضاف بإيد المالك.
   5) يكتب نفس الفريق والأقسام في office/office-db.enc عشان الملفين ما يختلفوش.

   الاستخدام: node scripts/office-org-people.mjs [--dry]
*/
import fs from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { unz, detIv, writeIfChanged } from './office-src-codec.mjs';

const PASS_FILE = process.env.OFFICE_PASS_FILE || ((process.env.HOME || '/root') + '/.vault/zayroclips-github-io-office-72c7a4/password');
const pw = process.env.OFFICE_PASS || fs.readFileSync(PASS_FILE, 'utf8').trim();
const dry = process.argv.includes('--dry');
const NOW = '2026-12-14T12:30:00.000Z';
const REV = '2026-12-14a';

const shell = fs.readFileSync('office/index.html', 'utf8');
const SALT = Buffer.from(/SALT=B\("([^"]+)"\)/.exec(shell)[1], 'base64');
const IV = Buffer.from(/IV=B\("([^"]+)"\)/.exec(shell)[1], 'base64');
const ITER = Number(/ITER=(\d+)/.exec(shell)[1]);
const CT = Buffer.from(/CT=B\("([^"]+)"\)/.exec(shell)[1], 'base64');
const outerKey = crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256');

function keyFor(env) {
  return (env.salt && env.iter) ? crypto.pbkdf2Sync(pw, Buffer.from(env.salt, 'base64'), env.iter, 32, 'sha256') : outerKey;
}
function decEnv(file) {
  const env = JSON.parse(fs.readFileSync(file, 'utf8'));
  const d = crypto.createDecipheriv('aes-256-gcm', keyFor(env), Buffer.from(env.iv, 'base64'));
  const ct = Buffer.from(env.ct, 'base64');
  d.setAuthTag(ct.subarray(ct.length - 16));
  return { env, text: unz(Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()])) };
}
function encEnv(file, env, text) {
  const body = /src\.enc$/.test(file) ? zlib.gzipSync(Buffer.from(text, 'utf8'), { level: 9 }) : Buffer.from(text, 'utf8');
  const iv = detIv(keyFor(env), body);
  const c = crypto.createCipheriv('aes-256-gcm', keyFor(env), iv);
  const ct = Buffer.concat([c.update(body), c.final(), c.getAuthTag()]);
  const out = { ...env, iv: iv.toString('base64'), ct: ct.toString('base64') };
  fs.writeFileSync(file + '.tmp', JSON.stringify(out));
  fs.renameSync(file + '.tmp', file);
}

const dec = crypto.createDecipheriv('aes-256-gcm', outerKey, IV);
dec.setAuthTag(CT.subarray(CT.length - 16));
let inner = Buffer.concat([dec.update(CT.subarray(0, CT.length - 16)), dec.final()]).toString('utf8');
const innerBefore = inner;
const dbEnv = decEnv('office/office-db.enc');
const db = JSON.parse(dbEnv.text);

/* ---------- أدوات ---------- */
function sliceArray(text, key) {
  const start = text.indexOf('\n  ' + key + ': [');
  if (start < 0) throw new Error('مفيش مصفوفة ' + key + ' في البذرة');
  const open = text.indexOf('[', start);
  let depth = 0, inStr = false, q = '', esc = false;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === q) inStr = false; continue; }
    if (c === '"' || c === "'") { inStr = true; q = c; continue; }
    if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') { depth--; if (depth === 0) return { open, close: i }; }
  }
  throw new Error('مصفوفة ' + key + ' مش مقفولة');
}
function replaceArray(text, key, arr) {
  const { open, close } = sliceArray(text, key);
  return text.slice(0, open) + JSON.stringify(arr, null, 2) + text.slice(close + 1);
}
function must(text, from, to, label) {
  if (text.indexOf(from) < 0) throw new Error('مش لاقي مكان التعديل: ' + label);
  return text.split(from).join(to);
}

/* ---------- 1) سطر شغل تحت كل قسم ---------- */
const DESC = {
  mgmt: ['بتستقبل التقارير والقرارات وتوافق عليها — مش بتنفّذ شغل بنفسها.', 'Receives reports and approvals. Does not execute work itself.'],
  content: ['المحتوى والفيديوهات من الكتابة لحد التسليم للنشر.', 'Content and videos, from script to delivery.'],
  dev: ['كود Cairo Taxi والموقع والأدوات الداخلية.', 'Cairo Taxi code, the website and internal tools.'],
  publish: ['رفع وجدولة كل منشور على القنوات ومتابعة أرقامه.', 'Uploads and schedules every post, then tracks its numbers.'],
  qa: ['البوابة الأخيرة: تدقيق كل تسليم قبل ما يتحسب خلص.', 'The last gate: every delivery is checked before it counts as done.'],
  risk: ['الحقوق والتراخيص والإفصاح قبل أي نشر.', 'Rights, licences and disclosure before anything is published.'],
  sales: ['العملاء والعروض ومتابعة التسليم معاهم.', 'Clients, offers and delivery follow-up.'],
  language: ['تدقيق كل نص عربي وإنجليزي وصوت الشركة برّه.', 'Proofs every Arabic and English text and owns the public voice.'],
  it: ['الموقع والمكتب والأدوات واللينكات الحية والنسخ الاحتياطي.', 'The site, the office, internal tools, live links and backups.'],
  products: ['تخطيط المنتجات والأسعار وتسليمها.', 'Product planning, pricing and delivery.'],
  security: ['مراجعة كل صلاحية قبل ما تتفعل وتسجيل مين طلبها وليه.', 'Reviews every permission before it goes live and logs who asked.'],
  training: ['اقتراح مهارات للفريق ومتابعة اللي اتعتمد.', 'Proposes team skills and follows up on the approved ones.'],
  archive: ['أرشيف الشركة والنسخ الاحتياطية والتحقق منها.', 'Company archive, backups and their verification.'],
  marketing: ['خطة التسويق والقنوات والمؤثرين والحملات.', 'Marketing plan, channels, influencers and campaigns.'],
  design: ['الكوفرات والثامبنيل والهوية البصرية لكل المحتوى.', 'Covers, thumbnails and the visual identity of all content.'],
  translation: ['ترجمة كل نص بينشر عربي وإنجليزي قبل النشر.', 'Translates every published text between Arabic and English.'],
  video: ['الفيديوهات الطويلة من الكتابة للرفع، والنشر على يوتيوب وتيك توك.', 'Long videos from script to upload, plus YouTube and TikTok publishing.']
};

/* ---------- 2) الناس ---------- */
const NEW_PEOPLE = [
  {
    id: 'p-nour', name: 'نور', title: 'رئيسة قسم الترجمة / Translation Lead', dept: 'translation', head: true,
    type: 'ai', availability: 'available', sample: false, color: '#4cc9f0', skin: '#e6c39c', height: 1.71,
    resp: ['ترجمة كل نص بينشر عربي وإنجليزي قبل النشر', 'مراجعة ترجمات باقي الأقسام', 'تسليم نسخة مترجمة لكل قسم في وقته'],
    delivers: { to: 'الإدارة', what: 'نص مترجم جاهز للنشر' },
    focus: 'ترجمة كل اللي بينشر على القنوات والموقع',
    agentId: 'agent-01M9T8ZXRRJCNX773BC0XEXYE0',
    lastUpdate: NOW, lastUpdateNote: 'اتعينت رئيسة لقسم الترجمة (14 ديسمبر)', rev: 1, updated_at: NOW, by: 'عبده'
  },
  {
    id: 'p-rami', name: 'رامي', title: 'رئيس قسم التصميم / Design Lead', dept: 'design', head: true,
    type: 'ai', availability: 'available', sample: false, color: '#c77dff', skin: '#c98f62', height: 1.79,
    resp: ['الكوفرات والثامبنيل والهوية البصرية', 'ستايل واحد لكل الشورتس والكروت', 'تسليم ملفات التصميم جاهزة للنشر'],
    delivers: { to: 'الإدارة', what: 'ملفات تصميم جاهزة + معيار بصري' },
    focus: 'المعيار البصري: احترافي واقعي — كروت وكوفرات',
    agentId: 'agent-01M9T8ZYNC7DPM3DNS9DW1M08Z',
    lastUpdate: NOW, lastUpdateNote: 'اتعين رئيس لقسم التصميم (14 ديسمبر)', rev: 1, updated_at: NOW, by: 'عبده'
  },
  {
    id: 'p-hala', name: 'هالة', title: 'رئيسة قسم التسويق / Marketing Lead', dept: 'marketing', head: true,
    type: 'ai', availability: 'available', sample: false, color: '#f0a93b', skin: '#dcae80', height: 1.7,
    resp: ['خطة التسويق والقنوات والحملات', 'متابعة المؤثرين وتقرير الأرقام الأسبوعي', 'تجهيز بريف كل حملة قبل ما تتنفذ'],
    delivers: { to: 'الإدارة', what: 'خطة حملة + تقرير أرقام أسبوعي' },
    focus: 'التسويق والقنوات والمؤثرين',
    agentId: 'agent-01M9T8ZZJKYPRZ27NR891RDHY5',
    lastUpdate: NOW, lastUpdateNote: 'اتعينت رئيسة لقسم التسويق (14 ديسمبر)', rev: 1, updated_at: NOW, by: 'عبده'
  },
  {
    id: 'p-uploader', name: 'وكيل الرفع', title: 'رفع الفيديوهات الطويلة / Long-video Upload Agent', dept: 'video',
    type: 'ai', availability: 'available', sample: false, color: '#ff6b9d', skin: '#b87c50', height: 1.74,
    resp: ['رفع الفيديوهين الطويلين على يوتيوب', 'العنوان والوصف والثامبنيل قبل الرفع', 'تأكيد الرفع على اللايف بعد النشر'],
    delivers: { to: 'رفعت', what: 'فيديو مرفوع + لينك اللايف' },
    focus: 'رفع الفيديوهات الطويلة',
    lastUpdate: NOW, lastUpdateNote: 'اتعين وكيل رفع الفيديوهات الطويلة (14 ديسمبر)', rev: 1, updated_at: NOW, by: 'عبده'
  }
];

const depts = JSON.parse(inner.slice(...(() => { const r = sliceArray(inner, 'departments'); return [r.open, r.close + 1]; })()));
const people = JSON.parse(inner.slice(...(() => { const r = sliceArray(inner, 'people'); return [r.open, r.close + 1]; })()));

const nextDepts = depts.map((d) => {
  const x = DESC[d.id];
  if (!x) return d;
  return { ...d, desc: x[0], descEn: x[1], rev: (d.rev || 1) + 1, updated_at: NOW, by: 'عبده' };
});
const missingDesc = nextDepts.filter((d) => !d.desc).map((d) => d.id);
if (missingDesc.length) throw new Error('أقسام من غير سطر شغل: ' + missingDesc.join(', '));

let nextPeople = people.map((p) => {
  if (p.id === 'p-refaat') {
    return { ...p, dept: 'video', depts: ['video', 'products'], head: true,
      title: 'رئيس قسم إنتاج الفيديو / Video Production Lead',
      rev: (p.rev || 1) + 1, updated_at: NOW, by: 'عبده',
      lastUpdateNote: 'بقى رئيس قسم إنتاج الفيديو (14 ديسمبر)' };
  }
  if (p.id === 'p-speed') {
    return { ...p, depts: ['content', 'video'], rev: (p.rev || 1) + 1, updated_at: NOW, by: 'عبده' };
  }
  return p;
});
const have = new Set(nextPeople.map((p) => p.id));
NEW_PEOPLE.forEach((p) => { if (!have.has(p.id)) nextPeople.push(p); });

/* كل قسم لازم يبقى فيه حد — والقسم اللي لسه بيتبني ميقولش «مفيش حد» */
const inDept = (id) => nextPeople.filter((p) => (p.depts && p.depts.length ? p.depts.indexOf(id) > -1 : p.dept === id)).length;
const empty = nextDepts.filter((d) => !inDept(d.id)).map((d) => d.id);
if (empty.length) throw new Error('أقسام لسه فاضية: ' + empty.join(', '));

inner = replaceArray(inner, 'departments', nextDepts);
inner = replaceArray(inner, 'people', nextPeople);
inner = must(inner, "dataRev: '2026-12-12d'", "dataRev: '" + REV + "'", 'dataRev');

/* ---------- 3) الرسم: سطر القسم + تعدد الأقسام للموظف + حالة التأسيس ---------- */
inner = must(inner,
  "var people = (st.people || []).filter(function (p) { return p.dept === d.id; });\n      html += '<div class=\"org-dept\"><h4>",
  "var people = (st.people || []).filter(function (p) { return (p.depts && p.depts.length ? p.depts.indexOf(d.id) > -1 : p.dept === d.id); });\n      html += '<div class=\"org-dept\"><h4>",
  'org filter');
inner = must(inner,
  "+ esc(d.name) + '</h4>';",
  "+ esc(d.name) + '</h4><div class=\"org-dept-desc\">' + esc(d.desc || '') + '</div>';",
  'org desc');
inner = must(inner,
  "<b style=\"color:#7d7689\">مفيش حد على القسم ده</b><small>أي مهمة على القسم ده بترجع للإدارة.</small>",
  "<b style=\"color:#ffd166\">تحت التأسيس</b><small>القسم لسه بيتبني — أي مهمة عليه بترجع للإدارة لحد ما يمسك حد.</small>",
  'empty state');
inner = must(inner,
  "html += '<div class=\"org-person\"><b>' + esc(p.name) + '</b><small>'",
  "html += '<div class=\"org-person\"><b>' + esc(p.name) + (p.head ? ' <em class=\"org-head\">رئيس القسم</em>' : '') + '</b><small>'",
  'head badge');

/* خريطة المكاتب 2D — نفس القواعد */
inner = must(inner,
  "var people = (s.people || []).filter(function (p) { return p.dept === d.id; });",
  "var people = (s.people || []).filter(function (p) { return (p.depts && p.depts.length ? p.depts.indexOf(d.id) > -1 : p.dept === d.id); });",
  'desk filter');
inner = must(inner, '<span class="desk-empty">مكتب فاضي</span>', '<span class="desk-empty">تحت التأسيس</span>', 'desk empty');

/* ستايل السطر */
inner = must(inner,
  '.org-dept h4{margin:0 0 8px;font-size:12.5px;color:#fff;display:flex;align-items:center;gap:7px}',
  '.org-dept h4{margin:0 0 8px;font-size:12.5px;color:#fff;display:flex;align-items:center;gap:7px}\n.org-dept-desc{font-size:11px;line-height:1.6;color:#9aa7b4;margin:-3px 0 9px}\n.org-head{font-style:normal;font-size:10px;color:#68e4ed;border:1px solid rgba(104,228,237,.4);border-radius:6px;padding:1px 5px;margin-inline-start:5px;vertical-align:middle}',
  'css');

/* ---------- 4) الدمج على الأجهزة: إضافة بس، مش استبدال ---------- */
inner = must(inner,
  "          if (savedRev !== SEED.meta.dataRev) {\n            parsed.people = JSON.parse(JSON.stringify(SEED.people));\n            parsed.departments = JSON.parse(JSON.stringify(SEED.departments));\n            parsed.projects = JSON.parse(JSON.stringify(SEED.projects));\n",
  "          if (savedRev !== SEED.meta.dataRev) {\n            /* دمج بالإضافة: البذرة بتضيف اللي ناقص وتحدّث اللي موجود بنفس الـid،\n               ومبتشيلش أي حد اتضاف من المتصفح. */\n            var mergeById = function (saved, seedArr) {\n              var out = JSON.parse(JSON.stringify(saved || []));\n              var at = {};\n              out.forEach(function (x, i) { if (x && x.id) at[x.id] = i; });\n              (seedArr || []).forEach(function (s) {\n                if (!s || !s.id) return;\n                if (at[s.id] == null) out.push(JSON.parse(JSON.stringify(s)));\n                else out[at[s.id]] = JSON.parse(JSON.stringify(s));\n              });\n              return out;\n            };\n            parsed.people = mergeById(parsed.people, SEED.people);\n            parsed.departments = mergeById(parsed.departments, SEED.departments);\n            parsed.projects = mergeById(parsed.projects, SEED.projects);\n",
  'merge');

const changed = inner !== innerBefore;
console.log(JSON.stringify({ dry, changed, depts: nextDepts.length, people: nextPeople.length,
  added: NEW_PEOPLE.map((p) => p.name), rev: REV,
  heads: nextPeople.filter((p) => p.head).map((p) => p.name) }, null, 1));
if (!changed || dry) process.exit(0);

/* ---------- 5) كتابة الـinner المشفّر ---------- */
const iv2 = detIv(outerKey, Buffer.from(inner, 'utf8'));
const c2 = crypto.createCipheriv('aes-256-gcm', outerKey, iv2);
const ct2 = Buffer.concat([c2.update(Buffer.from(inner, 'utf8')), c2.final(), c2.getAuthTag()]);
writeIfChanged('office/index.html', shell
  .replace(/IV=B\("[^"]+"\)/, 'IV=B("' + iv2.toString('base64') + '")')
  .replace(/CT=B\("[^"]+"\)/, 'CT=B("' + ct2.toString('base64') + '")'));

const src = decEnv('office/src.enc');
const B = JSON.parse(src.text);
B['index.html'] = inner;
encEnv('office/src.enc', src.env, JSON.stringify(B));

/* ---------- 6) نفس الفريق في office-db.enc ---------- */
db.departments = nextDepts;
db.people = nextPeople;
db.updated_at = NOW;
encEnv('office/office-db.enc', dbEnv.env, JSON.stringify(db));

console.log('inner + src.enc + office-db.enc updated');
