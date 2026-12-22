# ترتيب بناء AETHERPINS (فرع `merge-test`)

الفرع ده مش فرع تطوير — ده **تجميعة** لشغل خمسة، مبنية بالترتيب اللى تحت. أى حد يبغى يعيد بناءه يمشى على السطور بالترتيب، وما يعملش merge عشوائى.

## الترتيب

| # | المصدر | الكوميت | إيه فيه |
|---|---|---|---|
| 0 | `hasan/pins-speed` @ `9c0b0f7` | الأساس | سورس اللعبة كامل (٣٢ ملف) + `README-hasan.md` + استثناء `aetherpins-src/` من بيلد الموقع |
| 1 | باتش طارق `tariq-levels-110a794b.patch` | `69d8548` | المولّد الجديد + خامات فيزيا + مصيدة على رف + حارس وقوف + **عتبة سحب ٥٥٪** + تستات بمسار الإدخال الحقيقى |
| 2 | باتش حسن `hasan-inputmanager-fix.patch` | `177d40e` | `setPointerCapture` محمى — الدبوس مايفضلش معلّق |
| 3 | `ayman/i18n` @ `f3e440a` | `5d6e012` | الخمس لغات + منيو اللغة + RTL + 0005 (لغة النظام + مفاتيح إعلان) + 0006 (زرار Next + audit) + 0007 (أيقونات SVG + audit لكل لغة) |
| 4 | باتش أيمن `0008-one-tick-and-decisions.patch` | `8f0cff0` | العلامة ✓ على اللغة النشطة بس + قرارات الـi18n مكتوبة |
| 5 | `ziad/cg-quickfix` @ `4a37ed9` | `5d71d8d` | `deploy.mjs` · `user-select:none` · `AudioGate` (setMuted) |
| 6 | شغل بوب (zip: `bob-crazygames-patch`) | `e3979df` | `CrazyGamesPlatform.ts` · `CloudSave.ts` + دوال `main.ts` + زرار `b-ad2x` + إصلاح `#hint` |
| 7 | إصلاح المقطوع فى الـhint | `e3979df` | `maxHeight = floor(2 × line-height)` بالظبط ⇒ ٠ بكسل من السطر التالت |

## تعارضات اتحلّت

- **`index.html`** عند دمج زياد: خطوط أيمن الموسّعة (Devanagari/عربي) ضد `user-select:none` بتاع زياد. الحل: خطوط أيمن **+** قواعد زياد فى نفس السطر.
- **`package.json`** عند 0007: الباتش بيطلب `puppeteer-core ^24`، والفرع فيه `^26.3.0`. سايبينه `^26` والـ`audit` شغال عليه ومقيس.

## إيه اللى **ما** دخلش (لسه)

- **`0009`** (دورة اللغة) — ما وصلش. فحص «٤ ضغطات ترجّع لإنجليزى» مستنى الباتش.
- **منطقة لمس الدبوس (٩×٣١px) بتاع حسن** — ما وصلتش.
- مفاتيح بوب `adx2`/`adx2done`: استُبدلت بمفاتيح أيمن `ad_watch`.

## بنود مفتوحة لازم تتقفل قبل التسليم

- **مفتاح الـQA شغال على الحى (`?level=N` و`?qa=1`) — لازم يتشال قبل تسليم كريزى جيم.**
  بارامتر بيفتح أى مستوى لأى حد عنده اللينك، فمش حاجة تتسلّم. سايبه دلوقتى لحد ما محمود يخلّص قياس البند الإجبارى.
  لما يتشال: اطلع بيلد جديد، وأكّد إن `?qa=1` مابيفتحش حاجة وإن الصفحة رجعت زى الأول.

## البيلد المعتمد

- **`a14`** (لايف على main) · `index-tmU2VkHo.js` · 5,119,381 B · sha256 `b22412034292f9ba58db20f940795beea9c80811504d0e1a7e78f5cba44f7824` · `main 6e67f52`.
  فيه: كلم الهنت ٣٧px بحشو+٢، النقط `…` آخر النص المطوى، وشيل `mask-image` (كان بيبلع السطر التانى كامل)، وأيقونة `/aetherpins/favicon.ico`.
  **قاعدة:** اسم ملف الباندل هو hash المحتوى — لو الاسم مطابق والبايتات مختلفة، ده بيلد مش من نفس المصدر. اتأكد من الـsha256 بعد كل دفع (حصلت مرة فى دمج a14 ورجّعت النسخة المقاسة).
- **`a10`** (لايف على main) · `index-CC7bVd-T.js` · 5,119,399 B · md5 `18ff87b008ad7a8668fa4e2767811875` · sha256 `c5d9742960caafde355a3a5117c7713fd08ebb26a4520011c8e7556fcdca865c` · `main d7f8de4`.
  فيه: صندوق التعليمات نسخة واحدة فى الـDOM والاختيار فى الـJS (`window.AetherHint.toggle()`) · ليبل «Pins out / دبابيس مخلوعة» · `favicon.ico` فى الجذر ومضاف للـallowlist فى `build-public-pages.mjs`.
- **`a9`** (لايف على main) · `index-CzOPmgjv.js` · 5,119,359 B · md5 `59332fb8fd14e6eb25e10ee287553fc7` · sha256 `76727d7b9e2214a6e847fa7d0a53bc731ae82c278a93278c1150e3c36cc75c62` · `main ce12363`.
  فيه: مفتاح QA (`?level=N` · `?qa=1`) · إصلاح الغلط النحوى فى سكريبت البورتريه (كان بيمنع تمركز/تصغير اللوحة على الموبايل) · `dt` ممنوع يبقى سالب (كان العدّاد بيقف على ‑1).
  الفحوص: SWEEP 100/100 · TRAP 100/100 · STALL ٨٢ ٥٠/٥٠ · GUARD موجب/سالب · measure 10/10 · `node --check` على سكربتات الصفحة الحية · الكونسول نضيف على 360×640 (ما عدا `/favicon.ico` 404 من الجذر).
- **`a8`** (لايف على main) · `index-2sTeQAJ1.js` · 5,119,154 B · md5 `f760736aa943eb899cc3b46d424c8321` · sha256 `80ff5830467b09bd33021a809484b3069c0bfab2fee518eb063e62ca64595ce7` · `data-build="a8"` · `main 284b8b9`.
  نفس محرك a7 + المستويات المئة النهائية من ملف `levels100-a7-c9a937ee.ts` (بقى `src/levels/levels100.ts`، و`LevelGenerator.ts` بقى بيصدّر `LEVELS = LEVELS100`).
  الفحوص: SWEEP 100/100 · TRAP 100/100 · STALL ٨٢ ٥٠/٥٠ صفر وقفات · GUARD موجب/سالب · measure 10/10 · test.sh 15/0.
- **`a7`** · `index-OLM9d0Ei.js` · 4,956,942 B · md5 `2534dd5773ae079d26c873feab6a9a9e` · sha256 `05dba7eee8b29f808f90b412f7ef5e06021a68fdf26ba3521f1101eaabe7e364` · `data-build="a7"` + `console.log('build a7')` · `merge-test 48bb707`.
  فيه: مولّد طارق dac8c7f (احتكاك الكورة ٠٫٠٨ بدل ٠٫٥ · مصيدة على رف · حارس وقوف · عتبة ٥٥٪) + مادة الدبوس المقفول حسن + inputManager + i18n أيمن 0005–0008 + كويك-فيكس زياد + CrazyGames بوب.
  أرقام الفحص بعد تغيير الفيزيا: SWEEP 100/100 · TRAP 100/100 · STALL مستوى ٨٢ ٥٠/٥٠ بصفر وقفات · GUARD موجب/سالب تمام.
- **`a5`** · `index-BiuKi35N.js` · sha256 `fcc593f6c3d2edfb20c45da44011ddab` · `data-build="a5"` + `console.log('build a5')`.
- (`a6` · `index-Ds9xjX4l.js` — باتش حسن لوحده، اتبنى واتنشر دقيقة واتدمج فى a7.)
- (السابق: `a4` · `index-C5ex-f_K.js` · `7e539285…` — محفوظ فى تاريخ الفرع لو احتجنا رجوع.)
- ملاحظة قياس: `scripts/measure-note-and-menu.mjs` لازم يقيس `#hint .hintIn` (العنصر اللى عليه الكلم)، مش `#hint` الغلاف.
- إعادة البناء: `cd aetherpins-src && npm ci && npm run build` → `dist/`.
- نسخ البيلد للمعاينة: `rm -rf aetherpins && mkdir aetherpins && cp -r aetherpins-src/dist/* aetherpins/`.

## التحقق اللى لازم يعدى

```
cd aetherpins-src
npx tsc --noEmit                 # نضيف
npm run i18n:check               # 21/21
npx vitest run tests/Sweep.test.ts tests/Trap.test.ts tests/Stall.test.ts tests/Guard.test.ts
                                 # SWEEP 100/100 · TRAP 100/100 · STALL 0 · GUARD إيجابى/سلبى
npm run build
python3 -m http.server 8099 --directory dist &
node scripts/measure-note-and-menu.mjs   # ١٠ قياسات: صفر مقطوع · سطرين · ٠ من التالت
cd .. && node scripts/build-public-pages.mjs && bash test.sh   # 98 ملف · 15/0
```

## ملاحظة على زرار الإعلان

`#b-ad2x` مخفى بره كريزى جيم عن قصد: الشرط فى `renderEnd` هو `!!cg && d.won && d.pay > 0`، و`cg` بيتولد من `hasSDK()`. على الموقع العادى مفيش مزوّد إعلانات.
