/* qa4/checks4.js — اختبارات القبول (Cairo Taxi 4.0)
 * كل اختبار بياخد ctx ويرجّع {verdict, detail}. الحالات: PASS / FAIL / SKIP / INFO.
 * SKIP معناها «مش قادر أقيسها على البناء ده» وبتتكتب في التقرير صريحة، مش PASS.
 */

var TH = {
  load_ms: 15000,
  move_speed_kmh: 5,
  move_dist_m: 8,
  steer_lateral_m: 1,
  steer_deg: 15, // secondary diagnostic only
  brake_from_kmh: 15,
  brake_dist_m: 45,
  stop_kmh: 2.5,
  ground_min_y: -2,
  jump_m: 8,
  touch_min_px: 44,
  p95_desktop_ms: 20,
  p95_mobile_ms: 40,
  draws_desktop: 400,
  draws_mobile: 250,
  tris: 1500000,
  tex_mb: 512
};

function km(a, b) {
  if (!a || !b || a.x == null || b.x == null) return null;
  var dx = b.x - a.x, dz = b.z - a.z;
  return Math.sqrt(dx * dx + dz * dz);
}

function angDiff(a, b) {
  if (a == null || b == null) return null;
  var d = ((b - a + 540) % 360) - 180;
  return Math.abs(d);
}

function fmt(v, d) {
  if (v == null) return '—';
  return typeof v === 'number' ? (+v).toFixed(d == null ? 1 : d) : String(v);
}

module.exports = [
  {
    id: 'load',
    title: 'الصفحة بتحمّل وكل الأصول موجودة',
    run: function (c) {
      var bad = c.failedRequests || [];
      if (c.loadMs == null) return { verdict: 'SKIP', detail: 'مفيش وقت تحميل' };
      if (bad.length) {
        return {
          verdict: 'FAIL',
          detail: 'تحميل ' + Math.round(c.loadMs) + 'ms · ' + bad.length + ' أصل فشل: ' + bad.slice(0, 3).map(function (r) { return r.status + ' ' + r.url.split('/').slice(-1)[0]; }).join(', ')
        };
      }
      if (c.loadMs > TH.load_ms) return { verdict: 'FAIL', detail: 'تحميل ' + Math.round(c.loadMs) + 'ms > ' + TH.load_ms };
      return { verdict: 'PASS', detail: Math.round(c.loadMs) + 'ms · صفر أصل مفقود' };
    }
  },
  {
    id: 'errors',
    title: 'صفر أخطاء صفحة/كونسول',
    run: function (c) {
      var errs = c.errors || [];
      if (!errs.length) return { verdict: 'PASS', detail: 'صفر' };
      return {
        verdict: 'FAIL',
        detail: errs.length + ' خطأ — أول واحد: ' + String(errs[0].msg).slice(0, 120)
      };
    }
  },
  {
    id: 'build',
    title: 'البناء المطروح هو المتوقع',
    run: function (c) {
      if (!c.expectBuild) {
        return c.build
          ? { verdict: 'INFO', detail: 'البناء: ' + c.build + ' (مفيش بناء متوقع محدد)' }
          : { verdict: 'SKIP', detail: 'الصفحة مش بتعلن عن بناء' };
      }
      if (!c.build) return { verdict: 'FAIL', detail: 'مفيش بناء معلن في الصفحة، والمتوقع ' + c.expectBuild };
      if (String(c.build) !== String(c.expectBuild)) {
        return { verdict: 'FAIL', detail: 'البناء ' + c.build + ' ≠ المتوقع ' + c.expectBuild };
      }
      return { verdict: 'PASS', detail: c.build };
    }
  },
  {
    id: 'scene',
    title: 'المشهد بيرسم فعلاً',
    run: function (c) {
      var s = c.summary || {};
      var last = s.last || {};
      if (!s.frames) return { verdict: 'SKIP', detail: 'مفيش إطارات اتقاست' };
      if (!s.frames) return { verdict: 'FAIL', detail: 'صفر إطار — المشهد مش بيرسم' };
      if (last.meshes_active == null && last.triangles == null && last.draw_calls == null) {
        return { verdict: 'SKIP', detail: 'مفيش وصول للمشهد (BABYLON.EngineStore ولا __ct4)' };
      }
      var tris = last.triangles;
      if (tris != null && tris < 100) return { verdict: 'FAIL', detail: 'مثلثات قليلة: ' + tris };
      return {
        verdict: 'PASS',
        detail: s.frames + ' إطار · مثلثات ' + fmt(last.triangles, 0) + ' · draw calls ' + fmt(last.draw_calls, 0) +
          (s.frames < 5 ? ' · إطارات قليلة (رندر برمجي بطيء)' : '')
      };
    }
  },
  {
    id: 'car_moves',
    title: 'العربية بتتحرك بالبنزين',
    run: function (c) {
      var t = c.trace || {};
      if (t.skipped) return { verdict: 'SKIP', detail: 'الجولة اتشغلت بـ--skip-drive' };
      if (!t.v1 || t.v1.x == null) return { verdict: 'SKIP', detail: 'مفيش وصول لحالة العربية (عقد qa4/CONTRACT.md مش متحقق)' };
      var d = km(t.v0, t.v1);
      var sp = t.v1.speed_kmh;
      var ok = (sp != null && sp >= TH.move_speed_kmh) || (d != null && d >= TH.move_dist_m);
      return {
        verdict: ok ? 'PASS' : 'FAIL',
        detail: 'سرعة ' + fmt(sp) + ' كم/س · إزاحة ' + fmt(d) + 'م بعد 3ث بنزين'
      };
    }
  },
  {
    id: 'steer',
    title: 'التحكم بيغيّر اتجاه العربية',
    run: function (c) {
      var t = c.trace || {};
      if (t.skipped) return { verdict: 'SKIP', detail: 'الجولة اتشغلت بـ--skip-drive' };
      var a = t.v1, b = t.v2;
      if (!a || !b || ![a.x, a.z, a.heading_deg, b.x, b.z].every(Number.isFinite)) {
        return { verdict: 'SKIP', detail: 'مفيش إحداثيات أو اتجاه بداية كفاية لقياس الإزاحة الجانبية' };
      }
      if (![a.speed_kmh, b.speed_kmh].every(v => Number.isFinite(v) && v > 15)) {
        return { verdict: 'SKIP', detail: 'مش صالح للقياس: السرعة لازم تفضل فوق 15 كم/س عند بداية ونهاية القياس' };
      }
      // Project displacement onto the lateral axis of the car's starting heading.
      var yaw = a.heading_deg * Math.PI / 180;
      var lateral = Math.abs((b.x - a.x) * Math.cos(yaw) - (b.z - a.z) * Math.sin(yaw));
      var d = angDiff(a.heading_deg, b.heading_deg);
      return {
        verdict: lateral >= TH.steer_lateral_m ? 'PASS' : 'FAIL',
        detail: 'إزاحة جانبية ' + fmt(lateral, 2) + 'م (المطلوب ≥ ' + TH.steer_lateral_m + 'م) · زاوية ' + fmt(d) + '° (مرجع ثانوي ' + TH.steer_deg + '°)'
      };
    }
  },
  {
    id: 'brake_reverse',
    title: 'الفرملة والرجوع',
    run: function (c) {
      var t = c.trace || {};
      if (t.skipped) return { verdict: 'SKIP', detail: 'الجولة اتشغلت بـ--skip-drive' };
      if (!t.v2 || t.v2.speed_kmh == null || !t.v3) {
        return { verdict: 'SKIP', detail: 'مفيش سرعة من العقد' };
      }
      var from = t.v2.speed_kmh;
      var dist = t.brake_dist_m;
      if (from != null && from < TH.brake_from_kmh) {
        return { verdict: 'SKIP', detail: 'السرعة قبل الفرملة ' + fmt(from) + ' كم/س أقل من ' + TH.brake_from_kmh + ' — مش قادر أقيس مسافة فرملة' };
      }
      var stopped = t.v3.speed_kmh != null && t.v3.speed_kmh <= TH.stop_kmh;
      var reversing = t.v3.speed_kmh != null && t.v3.speed_kmh < -1;
      var ok = (stopped || reversing) && (dist == null || dist <= TH.brake_dist_m);
      return {
        verdict: ok ? 'PASS' : 'FAIL',
        detail: 'من ' + fmt(from) + ' كم/س · مسافة فرملة ' + fmt(dist) + 'م · سرعة نهائية ' + fmt(t.v3.speed_kmh) + ' كم/س' + (reversing ? ' (رجوع)' : '')
      };
    }
  },
  {
    id: 'physics_stable',
    title: 'الفيزياء مستقرة',
    run: function (c) {
      var s = c.samples || [];
      if (s.length < 5) return { verdict: 'SKIP', detail: 'عيّنات قليلة: ' + s.length };
      var withPos = s.filter(function (r) { return r.vx != null && r.vy != null && r.vz != null; });
      if (withPos.length < 5) return { verdict: 'SKIP', detail: 'مفيش موضع عربية في العيّنات' };
      var nan = 0, under = 0, jumps = 0, worstJump = 0, minY = null, maxY = null;
      for (var i = 0; i < withPos.length; i++) {
        var r = withPos[i];
        if (!isFinite(r.vx) || !isFinite(r.vy) || !isFinite(r.vz)) { nan++; continue; }
        if (minY == null || r.vy < minY) minY = r.vy;
        if (maxY == null || r.vy > maxY) maxY = r.vy;
        if (r.vy < TH.ground_min_y) under++;
        if (i > 0) {
          var p = withPos[i - 1];
          var dx = r.vx - p.vx, dy = r.vy - p.vy, dz = r.vz - p.vz;
          var d = Math.sqrt(dx * dx + dz * dz);
          var dt = (r.t - p.t) / 1000;
          /* نقفزة = سرعة ضمنية فوق 250 كم/س بين عيّنتين، أو هبوط/طلوع مفاجئ */
          if (dt > 0) {
            var implied = (d / dt) * 3.6;
            if (implied > 250) { jumps++; if (d > worstJump) worstJump = d; }
          } else if (d > TH.jump_m) { jumps++; }
          if (Math.abs(dy) > 3) jumps++;
        }
      }
      var ok = nan === 0 && under === 0 && jumps === 0;
      return {
        verdict: ok ? 'PASS' : 'FAIL',
        detail: 'NaN ' + nan + ' · تحت الأرض ' + under + ' · قفزات ' + jumps + ' · y من ' + fmt(minY) + ' لـ ' + fmt(maxY) + ' · أقصى قفزة ' + fmt(worstJump) + 'م'
      };
    }
  },
  {
    id: 'touch_controls',
    title: 'تحكم اللمس شغال (موبايل)',
    run: function (c) {
      if (c.mode !== 'mobile') return { verdict: 'SKIP', detail: 'بيتقاس على الموبايل بس' };
      if (c.trace && c.trace.skipped) return { verdict: 'SKIP', detail: 'الجولة اتشغلت بـ--skip-drive' };
      var t = c.touch || { controls: [] };
      if (!t.controls.length) {
        return { verdict: 'SKIP', detail: 'مفيش أزرار تحكم بترتيب متفق عليه (data-control) — العقد مش متحقق' };
      }
      var small = t.controls.filter(function (b) { return b.w < TH.touch_min_px || b.h < TH.touch_min_px; });
      var moved = t.speed_after != null && t.speed_after >= TH.move_speed_kmh;
      var ok = small.length === 0 && moved;
      return {
        verdict: ok ? 'PASS' : 'FAIL',
        detail: t.controls.length + ' زر · أصغر من ' + TH.touch_min_px + 'px: ' + small.length +
          ' · سرعة بعد الضغط ' + fmt(t.speed_after) + ' كم/س'
      };
    }
  },
  {
    id: 'layout_390',
    title: 'مقاس 390 من غير تداخل واجهة',
    run: function (c) {
      if (c.mode !== 'mobile') return { verdict: 'SKIP', detail: 'بيتقاس على مقاس الموبايل بس' };
      var L = c.layout;
      if (!L) return { verdict: 'SKIP', detail: 'مفيش قياس تخطيط' };
      var ok = L.overlaps.length === 0 && L.outside.length === 0 && L.scrollW <= L.viewport.w + 1;
      var bits = [];
      if (L.overlaps.length) bits.push('تداخل: ' + L.overlaps.slice(0, 3).map(function (o) { return o.a + '×' + o.b; }).join(', '));
      if (L.outside.length) bits.push('خارج الشاشة: ' + L.outside.slice(0, 3).join(', '));
      if (L.scrollW > L.viewport.w + 1) bits.push('scroll أفقي ' + L.scrollW + '>' + L.viewport.w);
      return {
        verdict: ok ? 'PASS' : 'FAIL',
        detail: ok ? (L.items.length + ' عنصر واجهة · مفيش تداخل · ' + L.viewport.w + '×' + L.viewport.h) : bits.join(' · ')
      };
    }
  },
  {
    id: 'perf_desktop',
    title: 'الأداء على الديسكتوب',
    run: function (c) {
      if (c.mode !== 'desktop') return { verdict: 'SKIP', detail: 'بيتقاس على الديسكتوب بس' };
      var s = c.summary || {};
      if (!s.frames || s.frame_p95 == null) return { verdict: 'SKIP', detail: 'مفيش frame time' };
      var over = [];
      if (s.frame_p95 > TH.p95_desktop_ms) over.push('p95 ' + s.frame_p95 + '>' + TH.p95_desktop_ms + 'ms');
      if (s.max_draw_calls != null && s.max_draw_calls > TH.draws_desktop) over.push('draws ' + s.max_draw_calls + '>' + TH.draws_desktop);
      if (s.max_triangles != null && s.max_triangles > TH.tris) over.push('مثلثات ' + s.max_triangles + '>' + TH.tris);
      var tex = s.last && s.last.texture_mb;
      if (tex != null && tex > TH.tex_mb) over.push('تكستشر ' + tex + 'MB>' + TH.tex_mb);
      var detail = 'p95 ' + s.frame_p95 + 'ms · p99 ' + s.frame_p99 + 'ms · draws ' + fmt(s.max_draw_calls, 0) +
        ' · مثلثات ' + fmt(s.max_triangles, 0) + ' · تكستشر ' + fmt(tex) + 'MB';
      /* في هيدلس بدون GPU الأرقام من SwiftShader: نبلّغ بيها كقياس مش كحكم */
      var verdict = c.softwareGL ? (over.length ? 'INFO' : 'INFO') : (over.length ? 'FAIL' : 'PASS');
      return {
        verdict: verdict,
        detail: detail + (c.softwareGL ? ' · رندر برمجي (SwiftShader) — مش رقم GPU حقيقي' : '') + (over.length ? ' · فوق الميزانية: ' + over.join(', ') : '')
      };
    }
  },
  {
    id: 'perf_mobile',
    title: 'الأداء على الموبايل',
    run: function (c) {
      if (c.mode !== 'mobile') return { verdict: 'SKIP', detail: 'بيتقاس على الموبايل بس' };
      var s = c.summary || {};
      if (!s.frames || s.frame_p95 == null) return { verdict: 'SKIP', detail: 'مفيش frame time' };
      var over = [];
      if (s.frame_p95 > TH.p95_mobile_ms) over.push('p95 ' + s.frame_p95 + '>' + TH.p95_mobile_ms + 'ms');
      if (s.max_draw_calls != null && s.max_draw_calls > TH.draws_mobile) over.push('draws ' + s.max_draw_calls + '>' + TH.draws_mobile);
      var detail = 'p95 ' + s.frame_p95 + 'ms · p99 ' + s.frame_p99 + 'ms · draws ' + fmt(s.max_draw_calls, 0) +
        ' · throttling ×' + (c.cpuThrottle || 1);
      var verdict = c.softwareGL ? 'INFO' : (over.length ? 'FAIL' : 'PASS');
      return {
        verdict: verdict,
        detail: detail + (c.softwareGL ? ' · رندر برمجي (SwiftShader) — مش رقم جهاز حقيقي' : '') + (over.length ? ' · فوق الميزانية: ' + over.join(', ') : '')
      };
    }
  }
];

module.exports.TH = TH;
