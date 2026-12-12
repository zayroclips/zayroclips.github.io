# جردة ريبو zayroclips.github.io — 12 ديسمبر 2026
قراءة فقط. مفيش أي تعديل اتعمل. المصدر: `origin/main` (126 ملف).

## الخلاصة
- **126 ملف** · **48 في الجذر** · **14 فولدر**.
- **صفر ملفين بنفس المحتوى بالبايت** (فحصت كل الـ126 بالـhash) — يعني مفيش نسخ مكررة حرفيًا.
- بس فيه **تكرار وظيفي** (نفس الحاجة من مكانين) و**8 سكربتات مرة واحدة بأسماء بأرقام** في الجذر.

## 1) الجذر — اللي مكانه صح
| النوع | الملفات | ملاحظة |
|---|---|---|
| صفحات الموقع العامة (12) | index · about · blog · community · contact · copyright · games · playlists · privacy · terms · videos · socials | سليمة، ومطابقة لـsitemap (12 loc) |
| بنية الموقع | `_redirects` · `robots.txt` · `sitemap.xml` · `manifest.webmanifest` · `sw.js` · `test.sh` | سليمة. `sw.js` مش بيكاش المكتب (0 ذكر لـoffice) — كويس |
| كود الموقع | `app.js` · `config.js` · `lang.js` · `lang-pages.*.js` (11) · `lang-cairo-taxi.js` | سليمة |
| ستايل | `styles.css` · `enhance.css` · `pages.css` | سليمة |
| تحويل الهوست | `redirect-old-host.js` | مكرر عمدًا (نسخة دائمة + سnippet في كل صفحة) — مكتوب في تعليقه |

## 2) الجذر — مشكلة
| الملف | المشكلة | المكان الصح المقترح |
|---|---|---|
| `rules.html` (22KB) | **صفحة كاملة لقواعد المكتب** — والقاعدة اتفق إنها تبقى **بانر جوه /office/**، مش صفحة على الموقع الرئيسي. كده القاعدة موجودة في مكانين وممكن يختلفوا | تتحول stub تحويل لـ`/office/` زي باقي صفحات المكتب، أو تتشال |
| `cairo-taxi-game.html` (17.8KB, noindex) | صفحة هبوط للعبة اللي ليها صفحتها الحقيقية `/cairo-taxi/` — نسختين لنفس المنتج | تتشال أو تبقى stub تحويل لـ`/cairo-taxi/` |
| `banner.mjs` + `banner68.mjs` | نسختين من نفس الأداة (الرقم = البيلد) | `scripts/office-banner.mjs` واحدة |
| `tasks62.mjs` + `tasks66.mjs` | نسختين — واحدة منهم مهجورة | `scripts/office-tasks.mjs` |
| `dept69.mjs` · `labelfix.mjs` · `outfit62.mjs` · `stack67.mjs` | سكربتات مرة واحدة بأسماء بأرقام | `scripts/` بأسماء واضحة |
| `v3/` (index.html + sw.js) | مجلد صفحة قديمة بقى stub تحويل | يتشال، والتحويل يتعمل في `_redirects` |

## 3) الفولدرات
| الفولدر | ملفات | وظيفته | الحالة |
|---|---|---|---|
| `assets/` | 28 | صور/فيديو/خطوط | سليم |
| `office/` | 14 | الحزمة المشفّرة + tasks.json + live/reports/office-db/skills enc | سليم — مفيش plaintext |
| `office-src/` | 10 | README-data-adapter + migrated/ (MIGRATION.md، diffs) | سليم ومرجع مفيد |
| `bot/` | 5 | بوت الموقع | سليم |
| `scripts/` | 4 | office-live-sync · office-reports · sync-youtube · test-run | سليم — **بس فيه مسار vault محلي hardcoded في اتنين منهم** |
| `_data/` | 3 | README · glossary.json · package.json | سليم |
| `data/` | 3 | team-reports.json · videos.json · posts-i18n.js | سليم |
| `tests/` | 3 | اختبارات (بيشغلها `test.sh`) | سليم |
| `build/` | 2 | مولّد الصفحات | سليم — المولّد متأخر عن الحي بشكل مقصود |
| `comments/` | 2 | نظام التعليقات | سليم |
| `.github/` | 1 | workflow مزامنة يوتيوب | سليم |
| `functions/` | 1 | Cloudflare function | سليم |

## 4) ملاحظة أمنية
`scripts/office-live-sync.mjs` و`scripts/office-reports.mjs` فيهم مسار ملف الباسورد كقيمة افتراضية:
`/home/sandbox/.vault/zayroclips-github-io-office-72c7a4/password`
مفيش كلمة سر متسجلة (فحصت)، بس المسار بيخص بيئة واحدة. الأفضل `OFFICE_PASS` من البيئة بس، والمسار يبقى اختياري.

## 5) المقترح النهائي
1. `rules.html` و`cairo-taxi-game.html` يتحولوا stubs تحويل (مش صفحات كاملة).
2. `v3/` يتشال.
3. الـ8 سكربتات → `scripts/` بأسماء واضحة + `scripts/README.md` سطر لكل واحد (بيعمل إيه وبيتشاف إمتى).
4. `reports/` جديد للتقارير المؤرخة.
5. `OFFICE_PASS` بدل مسار الـvault.
