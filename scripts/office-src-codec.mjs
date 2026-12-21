/* ترميز مصدر البناء (office/src.enc).
   الحمولة بتتضغط gzip قبل التشفير: الملف كان ١.٦ ميجا بيتكتب مع كل تصدير،
   وده كان بيعمل blob جديد في تاريخ الريبو كل مرة. القراءة بتقبل الشكل القديم
   (JSON عادي) عشان أي نسخة قديمة تفضل مقروءة. */
import zlib from 'node:zlib';
import fs from 'node:fs';
import crypto from 'node:crypto';

export function unz(buf) {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
  if (b.length > 2 && b[0] === 0x1f && b[1] === 0x8b) return zlib.gunzipSync(b).toString('utf8');
  return b.toString('utf8');
}

export function gz(obj) {
  return zlib.gzipSync(Buffer.from(JSON.stringify(obj), 'utf8'), { level: 9 });
}

/* IV ثابت مشتق من المفتاح والنص.
   كل كتابة كانت بتولّد IV عشوائي، فالناتج بيتغير بايت-ببايت حتى لو المحتوى هو هو،
   وgit بيحفظ blob كامل جديد كل مرة (مفيش delta على نص مشفّر). ده اللي كبّر
   office/src.enc وoffice/index.html لمئات الميجا في التاريخ.
   هنا الـIV = HMAC(المفتاح, النص): نفس المحتوى بنفس المفتاح = نفس البايتات،
   ونص مختلف = IV مختلف، ومفتاح مختلف = IV مختلف. يعني (مفتاح, IV) بيتكرر بس
   لما النص نفسه يتكرر — وده بالظبط المقصود. */
export function detIv(key, plaintext) {
  const h = crypto.createHmac('sha256', key);
  h.update(Buffer.isBuffer(plaintext) ? plaintext : Buffer.from(plaintext, 'utf8'));
  return h.digest().subarray(0, 12);
}

/* بصمة قصيرة للمفتاح تتحط جوه الظرف: لو المفتاح اتغير يوم تبان من غير فك تشفير. */
export function keyVersion(key) {
  return crypto.createHash('sha256').update(key).digest('hex').slice(0, 8);
}

/* مش بنكتب لو البايتات على القرص هى هى — الحماية التانية بعد detIv. */
export function writeIfChanged(file, data) {
  const next = Buffer.isBuffer(data) ? data : Buffer.from(String(data), 'utf8');
  try { if (fs.readFileSync(file).equals(next)) return false; } catch (e) { /* ملف جديد */ }
  fs.writeFileSync(file, next);
  return true;
}
