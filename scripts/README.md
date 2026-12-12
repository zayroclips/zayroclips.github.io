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
| `office-rule-banner-link.mjs` | يخلّي بانر `/office/` سطر واحد + لينك لـ`/rules.html` (المصدر الوحيد للقواعد) بدل تكرار النص (v70). | بعد أي تغيير في نص القاعدة. |
| `office-rename-archive-dept.mjs` | يغيّر اسم قسم الأرشيف لـ«المراجع والمصادر والأرشيف / References, Sources & Archive» في الـ inner + `src.enc` + `office-db.enc` + `_data/glossary.json` (v69). | مرة واحدة لكل تغيير اسم قسم. |
| `office-tasks-view-initial.mjs` | أول بناء لعرض صفحة المهام من `office/tasks.json` (v63). | مرجع تاريخي — اتبنى عليه `office-tasks-view-sections.mjs`. |
| `office-tasks-view-sections.mjs` | يبني عرض المهام بثلاث أقسام + «قائمة الإنجازات» (v66). | لما شكل صفحة المهام يتغيّر. |
| `office-tasks-stack.mjs` | يخلّي أقسام صفحة المهام فوق بعض بعرض كامل بدل ما كانت جنب بعض (v67). | مرة واحدة بعد `office-tasks-view-sections.mjs`. |
| `office-3d-outfits.mjs` | يوزّع بدلات 3D: 17 لون مختلف + بادج القسم على الصدر (v62). | لما البدلات أو ألوان الأقسام تتغيّر. |
| `office-shrink-labels.mjs` | يصغّر ليفلات أسماء المكاتب في مشهد 3D (v61). | لما الليفلات تخرج بره الكادر. |
| `office-live-sync.mjs` | يخلّي `office/live.enc` المنشور متساوي مع المصدر `live.json` جوه `src.enc`. | بعد أي بناء كامل للصفحة. |
| `office-reports.mjs` | يبني `office/reports.enc` من المصدر الثنائي اللغة ويرفض أي تقرير ناقص إنجليزي. | مع كل تقرير جديد. |

## عام
| السكربت | بيعمل إيه | إمتى يتشغّل |
| --- | --- | --- |
| `sync-youtube.mjs` | يزامن `data/videos.json` مع فيديوهات القناة من غير ما يمسح القديم. | مجدول كل 6 ساعات. |
| `test-run.mjs` | يشغّل كل الاختبارات ويفشل لو مفيش اختبار اشتغل. | قبل أي نشر. |

## ملاحظة
أي سكربت بيعدّل `office/index.html` لازم يعدّل كمان `index.html` جوه `src.enc` — الكود اللي بيشتغل فعليًا هو الـ inner المشفّر، مش `src.enc` لوحده.

## ⚠ v3/ — متتمسحش
`v3/index.html` صفحة تحويل قديمة لـ`/`، و`v3/sw.js` **شيم ترحيل**: بيمسح نفسه وبيحذف كاش `zayro-clips-v3` القديم ويعمل `unregister`. مسحه بيسيب المتصفحات القديمة اللي لسه شايله معلّقة على 404. **سيبه زي ما هو.**
