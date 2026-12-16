# scripts/

كل السكربتات هنا بتتشاف من **جذر الريبو** (المسارات فيها نسبية: `office/index.html`, `sw.js`).

## متغيّر البيئة
أي سكربت بيلمس ملفات المكتب المشفّرة محتاج `OFFICE_PASS` (باسكود المكتب). مفيش مسار افتراضي للفولت جوه الكود:

```
OFFICE_PASS='…' node scripts/office-rule-banner.mjs
```

## مكتب الشركة (office)
| السكربت | بيعمل إيه | إمتى يتشغّل |
| --- | --- | --- |
| `office-rule-banner.mjs` | يحقن بانر «قاعدة المكتب» جوه الـ inner HTML بتاع `office/index.html` (v64). | لما نص القاعدة يتغيّر أو البانر يتشال. |
| `office-rule-banner-lines.mjs` | يقسّم نص البانر لـ3 سطور مرقّمة عربي + إنجليزي (v68). | بعد `office-rule-banner.mjs` لو عايز البانر مقسّم. |
| `office-rule-banner-link.mjs` | أداة قديمة اتوقفت؛ القواعد جوه المكتب المحمي. | ما تتشغّلش. |
| `office-rename-archive-dept.mjs` | يغيّر اسم قسم الأرشيف لـ«المراجع والمصادر والأرشيف / References, Sources & Archive» في الـ inner + `src.enc` + `office-db.enc` + `_data/glossary.json` (v69). | مرة واحدة لكل تغيير اسم قسم. |
| `office-tasks-view-initial.mjs` | أول بناء لعرض صفحة المهام من `office/tasks.json` (v63). | مرجع تاريخي — اتبنى عليه `office-tasks-view-sections.mjs`. |
| `office-tasks-view-sections.mjs` | يبني عرض المهام بثلاث أقسام + «قائمة الإنجازات» (v66). | لما شكل صفحة المهام يتغيّر. |
| `office-tasks-stack.mjs` | يخلّي أقسام صفحة المهام فوق بعض بعرض كامل بدل ما كانت جنب بعض (v67). | مرة واحدة بعد `office-tasks-view-sections.mjs`. |
| `office-3d-outfits.mjs` | يوزّع بدلات 3D: 17 لون مختلف + بادج القسم على الصدر (v62). | لما البدلات أو ألوان الأقسام تتغيّر. |
| `office-shrink-labels.mjs` | يصغّر ليفلات أسماء المكاتب في مشهد 3D (v61). | لما الليفلات تخرج بره الكادر. |
| `office-board-seed.mjs` | يخلّي بذرة اللوحة (`OFFICE_SEED.tasks` جوه الـinner المشفّر) مطابقة لـ`office/office-db.enc`، وبيغيّر رقم النسخة (هاش المهام) عشان سكربت الدمج يضيف الجديد على الأجهزة من غير ما يمسح شغل المالك. بينده `office-export.mjs --board` أوتوماتيك. | مع كل تصدير للوحة. |
| `office-export.mjs` | خط التصدير الواحد: ياخد تصدير المهام (`tools todos query --json`) ويكتب `office/tasks-live.enc` + سطر في `office/live.enc`، و`--board` يولّد لوحة المكتب (`office/office-db.enc`) من نفس القائمة بالقسم والمسؤول من `data/office-task-map.json`، و`--reports` يبني `office/reports.enc` من `data/reports_src.json`. `--check` بيطبع عمر كل ملف بيانات ويخرج بكود 1 لو أي ملف أقدم من حده. | كل يوم قبل تقرير ١٠ص/١٠م، وقبل أي نشر للمكتب. |
| `office-live-sync.mjs` | يخلّي `office/live.enc` المنشور متساوي مع المصدر `live.json` جوه `src.enc`. | بعد أي بناء كامل للصفحة. |
| `office-reports.mjs` | يبني `office/reports.enc` من المصدر الثنائي اللغة ويرفض أي تقرير ناقص إنجليزي. | مع كل تقرير جديد. |
| `office-footer-telegram.mjs` | يحط لينك قناة تيليجرام (`t.me/zayroclips`) في فوتر المكتب بنفس شكل لينكات الموقع الرئيسي، في الـ inner + `src.enc`، وبيرفع نسخة الـ sw. | مرة واحدة، أو لو الفوتر اتغيّر. |
| `office-channel-stats-inline.mjs` | ينسخ سكريبت أرقام القناة من قشرة `office/index.html` جوه الـ inner المشفّر + `office-src/migrated/channel-stats.js`، عشان ما يضيعش لو القشرة اتبنت من جديد. | بعد أي تغيير في السكريبت ده. |

## كروت أرقام القناة
`office-src/channel-stats.js` هو مصدر السكريبت اللي بيرسم كروت (المشتركون/المشاهدات/الفيديوهات) في لوحة المكتب، وبيقرا `office/channel-stats.json` اللي بيتكتب من سكربت مزامنة يوتيوب. النسخة الشغالة متحقونة في آخر `office/index.html`.

## التقارير — المصدر والشكل
`data/reports_src.json` هو المصدر الوحيد للتقارير. كل تقرير لازم يكون عربي + إنجليزي من الأول
(`title_en`/`body_en` للتقرير اليومي والأسبوعي، `area_en`/`status_en`/`note_en` للتفاعلي والمكسور)،
وإلا `office-reports.mjs` بيرفض البناء. أقسام الفريق والسوشيال بتيجي من `data/team-reports.json`.

البناء بيشتغل أوتوماتيك على push لـ`data/reports_src.json` أو `data/todos_export.json`
(`.github/workflows/office-export.yml`) — محتاج سر `OFFICE_PASS` على الريبو. مفيش مصدر في ساندبوكس وكيل.

## عام
| السكربت | بيعمل إيه | إمتى يتشغّل |
| --- | --- | --- |
| `sync-youtube.mjs` | يزامن `data/videos.json` مع فيديوهات القناة، ويحذف من القائمة ما لم يعد علنيًا بعد فحص YouTube Data API. | مجدول كل 6 ساعات. |
| `test-run.mjs` | يشغّل كل الاختبارات ويفشل لو مفيش اختبار اشتغل. | قبل أي نشر. |

## ملاحظة
أي سكربت بيعدّل `office/index.html` لازم يعدّل كمان `index.html` جوه `src.enc` — الكود اللي بيشتغل فعليًا هو الـ inner المشفّر، مش `src.enc` لوحده.

## ⚠ v3/ — متتمسحش
`v3/index.html` صفحة تحويل قديمة لـ`/`، و`v3/sw.js` **شيم ترحيل**: بيمسح نفسه وبيحذف كاش `zayro-clips-v3` القديم ويعمل `unregister`. مسحه بيسيب المتصفحات القديمة اللي لسه شايله معلّقة على 404. **سيبه زي ما هو.**

## تحديث صفحة المهام المفتوحة
شغّل `node scripts/office-live-todos.mjs /path/to/current-export.json` من جذر الريبو مع `OFFICE_PASS`. ارفع `office/tasks-live.enc` بس، مش الملف الأصلي. الصفحة بتقرا الملف المشفّر بعد الدخول. السكربت بيحتفظ بالعنوان والقسم والحالة، وبيحوّل نوع المسؤول لشارة متابعة من غير ما يحتفظ بمعرّف المهمة أو بيانات صاحبها. ده تصدير للعرض، مش تعديل للداتابيز.

## تحديث الـsitemap مع النشر
شغّل `git config --local core.hooksPath .githooks` مرة واحدة في نسخة الريبو اللي بتنشر منها. قبل كل كوميت، الـhook بيولّد `sitemap.xml` من الصفحات الأساسية وتواريخ تغييراتها في Git، وبيضيفه لنفس الكوميت. صفحة من غير تعديل فعلي مش بيتغيّر تاريخها لمجرد إن فيه نشر جديد. للتوليد من آخر كوميت: `node scripts/update-sitemap.mjs`. استخدم نسخة بتاريخ Git كامل.

## روابط اللغات
الموقع على Cloudflare بيرجع نسخة باللغة المختارة من `?lang=`. من غير المعامل ده النسخة الإنجليزية هي الأساس. `functions/_middleware.js` بيستخدم قاموس `assets/i18n-pages.json` المولّد من نفس ملفات الترجمة اللي المتصفح بيستخدمها. الـhook بيولّده تلقائيًا من الملفات المجهزة للكوميت. لو بتشتغل من غير الـhook شغّل `node scripts/build-page-languages.mjs` قبل النشر.

## Cloudflare Pages
اضبط أمر البناء على `node scripts/build-public-pages.mjs` ومجلد النشر على `dist`. البناء بينسخ ملفات القناة المسموح بيها بس، ومش بينقل ملفات المكتب أو التقارير أو أدوات التطوير. ملفات المكتب بتفضل على GitHub Pages من غير تغيير. ما تستخدمش جذر الريبو كمجلد نشر Cloudflare.

## حماية فرع main

`main` محمي من الـforce-push (منع إعادة كتابة التاريخ) — إعداد جيت هاب على الريبو نفسه. الدفع العادي والـCI شغالين زي ما هم. لو احتجت force-push (تنضيف تاريخ)، لازم الحماية تتفتح دقايق وتتقفل تاني.
