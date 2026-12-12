/* qa4/overlay.js — وضع diagnostics ظاهر جوه اللعبة (Cairo Taxi 4.0)
 * بيعتمد على qa4/diag.js. بيتفعّل بـF3 أو بـ__diag.overlay.show().
 * البانل معلّم بـdata-diag="1" عشان اختبار تداخل الواجهة يستثنيه.
 */
(function (g) {
  'use strict';
  var D = g.__diag;
  if (!D) return;
  if (D.overlay && D.overlay.__installed) return;

  var el = null;
  var timer = null;
  var visible = false;

  var CSS = [
    'position:fixed',
    'left:8px',
    'bottom:8px',
    'z-index:2147483000',
    'margin:0',
    'padding:8px 10px',
    'background:rgba(0,0,0,.72)',
    'color:#d8f5c8',
    'font:11px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace',
    'direction:ltr',
    'text-align:left',
    'border-radius:8px',
    'pointer-events:none',
    'white-space:pre',
    'max-width:min(92vw,340px)',
    'box-shadow:0 2px 10px rgba(0,0,0,.4)'
  ].join(';');

  function fmt(v, d) {
    if (v == null) return '—';
    return typeof v === 'number' ? (+v).toFixed(d == null ? 1 : d) : String(v);
  }

  function render() {
    if (!el) return;
    var m = D.metrics();
    var st = D.stats();
    var s = D.summary();
    var v = D.vehicle();
    var rows = [
      'CAIRO TAXI 4.0 · diag',
      'build   ' + fmt(D.build()),
      'fps     ' + fmt(m.fps) + '   frame ' + fmt(m.frame_ms, 2) + 'ms',
      'p95     ' + fmt(s.frame_p95, 2) + 'ms  jank ' + fmt(s.jank_pct) + '%',
      'draws   ' + fmt(m.draw_calls) + '   tris ' + fmt(m.triangles),
      'tex     ' + fmt(m.texture_mb) + ' MB (' + fmt(m.textures) + ')',
      'meshes  ' + fmt(m.meshes_active) + '/' + fmt(m.meshes),
      'cars    ' + fmt(st.cars) + '   peds ' + fmt(st.peds),
      'bodies  ' + fmt(st.phys_bodies),
      'speed   ' + fmt(v.speed_kmh) + ' km/h',
      'pos     ' + fmt(v.x) + ', ' + fmt(v.z)
    ];
    el.textContent = rows.join('\n');
  }

  function show() {
    if (!el) {
      el = document.createElement('div');
      el.setAttribute('data-diag', '1');
      el.setAttribute('aria-hidden', 'true');
      el.style.cssText = CSS;
      document.body.appendChild(el);
    }
    el.style.display = 'block';
    visible = true;
    if (!timer) {
      render();
      timer = setInterval(render, 250);
    }
  }

  function hide() {
    visible = false;
    if (el) el.style.display = 'none';
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function toggle() {
    visible ? hide() : show();
  }

  g.addEventListener('keydown', function (ev) {
    if (ev && ev.key === 'F3') {
      ev.preventDefault();
      toggle();
    }
  });

  D.overlay = {
    __installed: true,
    show: show,
    hide: hide,
    toggle: toggle,
    visible: function () {
      return visible;
    },
    element: function () {
      return el;
    }
  };

  /* شغّل القياس تلقائي لما البانل يظهر */
  var origShow = show;
  D.overlay.show = function () {
    if (typeof D.start === 'function') D.start();
    origShow();
  };

  if (g.__DIAG_AUTO === true) D.overlay.show();
})(window);
