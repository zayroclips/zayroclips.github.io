# data-adapter.js — طبقة البيانات الواحدة

جسر `window.OfficeStore` فوق `OfficeDB.update(mutator, note)`.

## الدمج
1. انسخ `data-adapter.js` لشجرة مصدر المكتب.
2. في `index.html`: `<script src="data-adapter.js"></script>` قبل `office.js`.
3. مفيش أي تغيير مطلوب في الشاشات عشان يشتغل: لو `OfficeDB` مش موجود بيشتغل محلي
   (localStorage) بنفس السلوك القديم، و`C.save()` بتبقى no-op لما OfficeDB يبقى موجود.

## الواجهة
- `OfficeStore.upsert(entity, rec, note)` — إضافة أو تعديل بنفس الـid، بيختم `updatedAt` و`by`.
- `OfficeStore.patch(entity, id, fn, note)` — تعديل جزئي لسجل واحد.
- `OfficeStore.remove(entity, id, note)`
- `OfficeStore.log(note)` — سطر في `activity` باسم صاحبه.
- `OfficeStore.prefs()` / `setPrefs({...})` — تفضيلات المستخدم (role, viewMode, teamMemberId,
  clientProjectId, showLeads) بره المستند المشترك.
- `OfficeStore.status()` — `synced | saving | offline | error`.

## الـ17 نقطة ترحيل
موجودة في `office-db-migration.md` عند عبده (before/after بالظبط)، والتنفيذ بعده بعد الدمج.
