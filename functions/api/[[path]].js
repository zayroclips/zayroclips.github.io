/* ZAYRO CLIPS — باك-إند التصويت والتعليقات.
   Cloudflare Pages Function على نفس المشروع، والتخزين KV (ZAYRO_KV).
   العقد مع الموقع: POST /api بجسم JSON فيه type، والرد {ok:true}.
   الأنواع: rate · idea · contact · vote · comment.
   القراءة: GET /api?comments=<page> بترجع التعليقات المعتمدة بس.
   الإدارة: GET/POST /api?mod=1 مع هيدر x-admin — معلّق/موافقة/رفض.
   قواعد ثابتة:
   - التعليق بيتحفظ pending ومش بيظهر لحد ما حد يوافق عليه.
   - التصويت بيظهر فورًا (مفيش محتوى).
   - تعليق واحد كل ٦٠ ثانية لكل IP، وحد أقصى للطول.
   - مفيش توكن في الريبو: env.ADMIN_TOKEN. */
const JSONH = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const j = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: JSONH });
const MAX_NAME = 40, MAX_TEXT = 600, MAX_MSG = 1200, RATE_WINDOW = 60;

async function sha(v) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 24);
}
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
/* الروابط والوسوم ممنوعة في التعليق: نص بس. */
const stripTags = (s) => s.replace(/<[^>]*>/g, '').replace(/https?:\/\/\S+/gi, '').trim();

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const kv = env.ZAYRO_KV;
  if (!kv) return j({ ok: false, error: 'storage' }, 503);

  const admin = env.ADMIN_TOKEN && request.headers.get('x-admin') === env.ADMIN_TOKEN;

  /* ---------- الإدارة ---------- */
  if (url.searchParams.get('requests')) {
    if (!admin) return j({ ok: false, error: 'auth' }, 401);
    /* تحديث حالة طلب: new / closed / deleted */
    if (request.method === 'POST') {
      let b = {};
      try { b = JSON.parse(await request.text()); } catch (e) { return j({ ok: false, error: 'json' }, 400); }
      const rid = clean(b.id, 40);
      const item = rid && await kv.get('r:' + rid, 'json');
      if (!item) return j({ ok: false, error: 'missing' }, 404);
      const wasOpen = item.status === 'new';
      if (b.action === 'delete') {
        await kv.delete('r:' + rid);
        if (wasOpen) {
          const n0 = Math.max(0, (Number(await kv.get('meta:requests')) || 1) - 1);
          await kv.put('meta:requests', String(n0));
        }
      } else {
        const st = clean(b.status, 12) === 'closed' ? 'closed' : 'new';
        item.status = st;
        item.closedAt = st === 'closed' ? Date.now() : null;
        await kv.put('r:' + rid, JSON.stringify(item));
        if (wasOpen && st !== 'new') {
          const n = Math.max(0, (Number(await kv.get('meta:requests')) || 1) - 1);
          await kv.put('meta:requests', String(n));
        }
      }
      return j({ ok: true });
    }
    const ids = (await kv.get('ridx', 'json')) || [];
    const out = [];
    for (const id of ids.slice(-200)) {
      const v = await kv.get('r:' + id, 'json');
      if (v) out.push(v);
    }
    out.sort((a, b) => b.at - a.at);
    return j({ ok: true, requests: out, count: out.filter((x) => x.status === 'new').length });
  }

  if (url.searchParams.get('mod')) {
    if (!admin) return j({ ok: false, error: 'auth' }, 401);
    if (request.method === 'GET') {
      const out = [];
      let cursor;
      do {
        const page = await kv.list({ prefix: 'c:', cursor });
        for (const k of page.keys) {
          const v = await kv.get(k.name, 'json');
          if (v && v.status === 'pending') out.push(v);
        }
        cursor = page.list_complete ? null : page.cursor;
      } while (cursor);
      out.sort((a, b) => b.at - a.at);
      return j({ ok: true, pending: out, count: out.length });
    }
    let body = {};
    try { body = JSON.parse(await request.text()); } catch (e) { return j({ ok: false, error: 'json' }, 400); }
    const id = clean(body.id, 40), act = clean(body.action, 10);
    if (!id || !['approve', 'reject'].includes(act)) return j({ ok: false, error: 'input' }, 400);
    const key = 'c:' + id;
    const item = await kv.get(key, 'json');
    if (!item) return j({ ok: false, error: 'missing' }, 404);
    if (act === 'approve') {
      const wasPending = item.status === 'pending';
      item.status = 'approved'; item.approvedAt = Date.now();
      await kv.put(key, JSON.stringify(item));
      /* العدّاد لازم ينزل مع الموافقة كمان، مش مع الحذف بس */
      if (wasPending) {
        const pend = Math.max(0, (Number(await kv.get('meta:pending')) || 1) - 1);
        await kv.put('meta:pending', String(pend));
      }
    }
    else { await kv.delete(key); }
    return j({ ok: true });
  }

  /* ---------- حذف تعليق بتوكن صاحبه ---------- */
  if (url.searchParams.get('delete')) {
    const id = clean(url.searchParams.get('id'), 40);
    const tok = String(url.searchParams.get('delete') || '');
    const item = id && await kv.get('c:' + id, 'json');
    if (!item || !item.dt || (await sha(tok)) !== item.dt) return j({ ok: false, error: 'token' }, 403);
    await kv.delete('c:' + id);
    if (item.status === 'pending') {
      const pend = Math.max(0, (Number(await kv.get('meta:pending')) || 1) - 1);
      await kv.put('meta:pending', String(pend));
    }
    return j({ ok: true, deleted: true });
  }

  /* ---------- عدّاد عام (بيدخله المكتب) ---------- */
  /* ---------- إعادة عدّ المعلّق من الـKV (تصحيح ذاتى للعدّاد) ---------- */
  if (url.searchParams.get('recount')) {
    if (!admin) return j({ ok: false, error: 'auth' }, 401);
    let cursor, pending = 0, seen = 0;
    do {
      const page = await kv.list({ prefix: 'c:', cursor });
      for (const k of page.keys) {
        const v = await kv.get(k.name, 'json');
        seen++;
        if (v && v.status === 'pending') pending++;
      }
      cursor = page.list_complete ? null : page.cursor;
    } while (cursor);
    await kv.put('meta:pending', String(pending));
    /* ونفس الحكاية لطلبات الحذف */
    let cursor2, openReqs = 0;
    do {
      const page2 = await kv.list({ prefix: 'r:', cursor: cursor2 });
      for (const k of page2.keys) {
        const v = await kv.get(k.name, 'json');
        if (v && v.status === 'new') openReqs++;
      }
      cursor2 = page2.list_complete ? null : page2.cursor;
    } while (cursor2);
    await kv.put('meta:requests', String(openReqs));
    return j({ ok: true, pending, requests: openReqs, scanned: seen });
  }

  if (request.method === 'GET' && url.searchParams.get('stats')) {
    const pending = Number(await kv.get('meta:pending')) || 0;
    const requests = Number(await kv.get('meta:requests')) || 0;
    return new Response(JSON.stringify({ ok: true, pending, requests, api: 3 }), { status: 200, headers: { ...JSONH, 'access-control-allow-origin': '*' } });
  }

  /* ---------- قراءة التعليقات المعتمدة ---------- */
  if (request.method === 'GET') {
    const page = clean(url.searchParams.get('comments') || 'community', 40);
    const ids = (await kv.get('idx:' + page, 'json')) || [];
    const items = [];
    for (const id of ids.slice(-100)) {
      const v = await kv.get('c:' + id, 'json');
      if (v && v.status === 'approved') items.push({ id: v.id, name: v.name, text: v.text, at: v.at, lang: v.lang });
    }
    items.sort((a, b) => b.at - a.at);
    return j({ ok: true, comments: items });
  }

  /* ---------- الكتابة ---------- */
  let p = {};
  try { p = JSON.parse(await request.text()); } catch (e) { return j({ ok: false, error: 'json' }, 400); }
  const type = clean(p.type, 12);
  const lang = clean(p.lang, 2) || 'ar';
  const ip = request.headers.get('cf-connecting-ip') || '0';
  const who = await sha(ip + '|' + (env.RATE_SALT || 'zayro'));

  if (type === 'comment') {
    const name = clean(stripTags(p.name), MAX_NAME) || 'زائر';
    const text = clean(stripTags(p.text || p.message), MAX_TEXT);
    const page = clean(p.page, 40) || 'community';
    if (text.length < 2) return j({ ok: false, error: 'short' }, 400);
    /* الموافقة أساس المعالجة (قانون ١٥١/٢٠٢٠): بنسجّل وقتها ونسخة الإشعار المعروض.
       من غيرها مفيش أساس، فبنرفض. */
    if (p.consent !== true) return j({ ok: false, error: 'consent' }, 400);
    const consentAt = Number(p.consentAt) || Date.now();
    let notice = clean(p.notice, 400);
    let noticeFallback = false;
    if (notice.length < 10) {
      /* لو الترجمة ناقصة، بنسجّل نص الإشعار المعتمد بدل ما نرفض الزائر */
      notice = 'بإرسال التعليق إنت موافق إننا نحفظ نصه ووقت إرساله وبصمة مشتقة من عنوان IP — عشان نراجعه وننشره ونمنع الإساءة. ومش بيظهر غير بعد الموافقة.';
      noticeFallback = true;
    }
    /* حد السبام: تعليق واحد كل ٦٠ ثانية لكل IP */
    const rlKey = 'rl:' + who;
    if (await kv.get(rlKey)) return j({ ok: false, error: 'slow', retry: RATE_WINDOW }, 429);
    await kv.put(rlKey, '1', { expirationTtl: RATE_WINDOW });
    const id = crypto.randomUUID().slice(0, 12);
    /* توكن حذف للزائر: بيتخزن hash بس، وبيترجع مرة واحدة وقت الإرسال.
       الزائر يقدر يسحب تعليقه حتى وهو لسه مستنى الموافقة. */
    const dt = crypto.randomUUID().replace(/-/g, '').slice(0, 24);
    const item = { id, name, text, page, lang, at: Date.now(), status: 'pending', who, dt: await sha(dt),
      consentAt, notice, noticeHash: await sha(notice), noticeFallback };
    await kv.put('c:' + id, JSON.stringify(item));
    const idx = (await kv.get('idx:' + page, 'json')) || [];
    idx.push(id);
    await kv.put('idx:' + page, JSON.stringify(idx.slice(-500)));
    /* عدّاد المعلّق — صفحة المكتب بتقراه */
    const pend = Number(await kv.get('meta:pending')) || 0;
    await kv.put('meta:pending', String(pend + 1));
    return j({ ok: true, pending: true, id, deleteToken: dt });
  }

  /* ---------- طلب حذف / معرفة المحفوظ ----------
     بيتحفظ بحالة new، والرد خلال ٦ أيام عمل. من غير حساب للزائر. */
  if (type === 'delreq') {
    const kind = clean(p.kind, 20) === 'stored' ? 'stored' : 'comment';
    const text = clean(stripTags(p.text || p.message), MAX_MSG);
    const email = clean(p.email, 80);
    if (text.length < 5) return j({ ok: false, error: 'short' }, 400);
    if (!email && !clean(p.name, MAX_NAME)) return j({ ok: false, error: 'contact' }, 400);
    const id = crypto.randomUUID().slice(0, 12);
    const item = { id, type: 'delreq', kind, text, email, name: clean(stripTags(p.name), MAX_NAME), lang,
      at: Date.now(), status: 'new', who, consentAt: p.consent === true ? (Number(p.consentAt) || Date.now()) : null };
    await kv.put('r:' + id, JSON.stringify(item));
    const ridx = (await kv.get('ridx', 'json')) || [];
    ridx.push(id);
    await kv.put('ridx', JSON.stringify(ridx.slice(-500)));
    const open = Number(await kv.get('meta:requests')) || 0;
    await kv.put('meta:requests', String(open + 1));
    return j({ ok: true, id, days: 6 });
  }

  if (type === 'vote' || type === 'rate') {
    const poll = clean(p.poll, 40) || 'default';
    const value = clean(p.value, 60);
    if (!value) return j({ ok: false, error: 'input' }, 400);
    if (p.consent === true) await kv.put('meta:vote-consent', String((Number(await kv.get('meta:vote-consent')) || 0) + 1)).catch(() => {});
    const key = 'v:' + poll + ':' + (await sha(value));
    const cur = Number(await kv.get(key)) || 0;
    await kv.put(key, String(cur + 1));
    return j({ ok: true });
  }

  if (type === 'idea' || type === 'contact') {
    const id = crypto.randomUUID().slice(0, 12);
    const item = { id, type, name: clean(stripTags(p.name), MAX_NAME), email: clean(p.email, 80), text: clean(stripTags(p.message || p.value), MAX_MSG), lang, at: Date.now(), who };
    await kv.put('m:' + id, JSON.stringify(item));
    return j({ ok: true });
  }

  return j({ ok: false, error: 'type' }, 400);
}
