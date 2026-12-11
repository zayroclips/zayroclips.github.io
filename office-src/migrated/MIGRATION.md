# ترحيل المكتب لـ OfficeDB — التسليم

المصدر: main @ 6aca2dc (آخر نسخة فيها إصلاحات الحارس).

## اللي في الفولدر
- `data-adapter.js` (في office-src/) — طبقة `OfficeStore` فوق `OfficeDB.update`.
- `migrated/forms.js` · `panels.js` · `boot.js` · `enterprise.js` · `office.js` — النسخ المعدّلة كاملة.
- `migrated/changes.diff` — نفس التعديلات كـdiff للمراجعة (210 سطر).

## خطوة البناء المطلوبة
`data-adapter.js` لازم يتحمّل **قبل** `office.js` في ترتيب السكربتات (office.js بيستخدم OfficeStore في `log()`).
لو OfficeDB لسه مش متحمّل، الـadapter بيشتغل محلي بنفس السلوك القديم — يعني الترتيب مش هيبوّظ حاجة.

## اللي اتغير بالظبط
| الملف | قبل | بعد |
|---|---|---|
| forms.js | `S().people.push` + `C.log` | `OfficeStore.upsert('people', …)` |
| forms.js | `C.log('تعديل عضو')` | `OfficeStore.upsert('people', Object.assign({}, p, data), …)` |
| forms.js | قسم/مشروع/مهمة (إضافة وتعديل) | نفس النمط على departments/projects/tasks |
| panels.js | اجتماع جديد + توفر العضو | `OfficeStore.upsert('meetings'/'people', …)` |
| boot.js | addPerson/addTask/نقل مرحلة | `OfficeStore.upsert` |
| boot.js | اسم النشاط (meta) | `OfficeStore.setSetting('company'/'tagline'/'ownerName', …)` |
| boot.js | toggleLeads/permRole | `OfficeStore.setPrefs({…})` (تفضيلات محلية، مش في الملف) |
| enterprise.js | وحدة أعمال/قرار جديد/اعتماد قرار | `OfficeStore.upsert('businessUnits'/'decisions', …)` |
| office.js | `log()` وسجل قرار SLA | `OfficeStore.log(…)` كمان (كل سطر بياخد id و by) |

**مالوش لازمة يتلمس:** `leads` و`financeEntries` (قرار الإدارة: محليين)، و`reports.enc` و`live.enc`.

## سطرين تنبيه في الواجهة (بموافقة الإدارة)
- تحت خانة «ملاحظات اجتماع جديد» في panels.js
- تحت خانة «المخرج المطلوب» في نموذج المهمة

النص: «كل الفريق بيشوف اللي بتكتبه هنا — آراء أو ملاحظات شخصية على حد تكتبها برّه المكتب.»

## اللي لسه ناقص (مش في الترحيل ده)
- الهوية: `OfficeStore.prefs().teamMemberId` لازم تتحدد لكل موظف عند فتح القفل، وإلا الحارس هيشوفه guest.
- القرار التلقائي لـSLA لسه بيتحسب في المتصفح؛ محتاج يتنفذ بـupdate واحد عشان ميترررش من أكتر من جهاز.
