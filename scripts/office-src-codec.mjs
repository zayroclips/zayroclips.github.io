/* ترميز مصدر البناء (office/src.enc).
   الحمولة بتتضغط gzip قبل التشفير: الملف كان ١.٦ ميجا بيتكتب مع كل تصدير،
   وده كان بيعمل blob جديد في تاريخ الريبو كل مرة. القراءة بتقبل الشكل القديم
   (JSON عادي) عشان أي نسخة قديمة تفضل مقروءة. */
import zlib from 'node:zlib';

export function unz(buf) {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
  if (b.length > 2 && b[0] === 0x1f && b[1] === 0x8b) return zlib.gunzipSync(b).toString('utf8');
  return b.toString('utf8');
}

export function gz(obj) {
  return zlib.gzipSync(Buffer.from(JSON.stringify(obj), 'utf8'), { level: 9 });
}
