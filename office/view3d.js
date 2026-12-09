/* ZAYRO CLIPS — Virtual Office · 3D scene (Three.js from CDN, no build step) */
(function () {
  'use strict';
  var C = window.OfficeCore;
  var THREE = null, renderer = null, scene = null, camera = null, root = null;
  var REDUCE_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var walkers = [], zoneMap = {}, lastFrame = 0;
  var pickables = [], hovered = null, raf = null, ready = false, disposed = false;
  var stageEl = null, canvasEl = null;
  var cam = { az: -0.62, pol: 0.62, dist: 23, tx: 2.0, ty: 0.6, tz: -1.0, dAz: -0.62, dPol: 0.62, dDist: 23, dtx: 2.0, dty: 0.6, dtz: -1.0, userZoom: false };
  var drag = null, pinch = null;
  var THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js';

  function S() { return C.state; }
  function esc(s) { return C.esc(s); }

  /* ---------- text sprites ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function labelSprite(text, o) {
    o = o || {};
    var w = o.w || 512, h = o.h || 128;
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = (o.weight || '700') + ' ' + (o.size || 58) + 'px Cairo, "DM Sans", sans-serif';
    if (o.bg) {
      ctx.fillStyle = o.bg;
      roundRect(ctx, 6, 6, w - 12, h - 12, 26);
      ctx.fill();
      if (o.border) { ctx.strokeStyle = o.border; ctx.lineWidth = 4; ctx.stroke(); }
    }
    ctx.fillStyle = o.color || '#ffffff';
    ctx.fillText(text, w / 2, h / 2 + 2);
    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
    var sp = new THREE.Sprite(mat);
    var sx = o.scale || 3.2;
    sp.scale.set(sx, sx * (h / w), 1);
    sp.renderOrder = 12;
    return sp;
  }

  /* ---------- room ---------- */
  function buildRoom() {
    var floor = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 24),
      new THREE.MeshStandardMaterial({ color: 0x0c0c15, roughness: 0.92, metalness: 0.05 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    root.add(floor);

    var base = new THREE.Mesh(new THREE.BoxGeometry(34.6, 0.4, 24.6),
      new THREE.MeshStandardMaterial({ color: 0x090910, roughness: 1 }));
    base.position.y = -0.21;
    root.add(base);

    var grid = new THREE.GridHelper(34, 34, 0x68e4ed, 0x1a2331);
    grid.material.transparent = true;
    grid.material.opacity = 0.16;
    grid.position.y = 0.012;
    root.add(grid);

    var wallMat = new THREE.MeshStandardMaterial({ color: 0x12121c, roughness: 0.85, metalness: 0.1 });
    var back = new THREE.Mesh(new THREE.BoxGeometry(33, 6, 0.25), wallMat);
    back.position.set(0, 3, -11.6);
    root.add(back);
    var left = new THREE.Mesh(new THREE.BoxGeometry(0.25, 6, 23.4), wallMat);
    left.position.set(-16.4, 3, 0);
    root.add(left);
    var right = new THREE.Mesh(new THREE.BoxGeometry(0.25, 6, 23.4), wallMat);
    right.position.set(16.4, 3, 0);
    root.add(right);

    var neonPink = new THREE.Mesh(new THREE.BoxGeometry(33, 0.09, 0.09),
      new THREE.MeshStandardMaterial({ color: 0xff4d9d, emissive: 0xff4d9d, emissiveIntensity: 2.2 }));
    neonPink.position.set(0, 0.1, -11.45);
    root.add(neonPink);
    var neonCyan = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 23.4),
      new THREE.MeshStandardMaterial({ color: 0x68e4ed, emissive: 0x68e4ed, emissiveIntensity: 2 }));
    neonCyan.position.set(-16.25, 0.1, 0);
    root.add(neonCyan);

    /* title on back wall */
    var t = labelSprite(((S().meta && S().meta.company) || 'ZAYRO CLIPS') + ' — المقر', { w: 1024, h: 160, size: 76, color: '#ffffff', bg: 'rgba(10,10,16,0.75)', border: 'rgba(255,77,157,0.8)', scale: 9 });
    t.position.set(2.5, 4.6, -11.4);
    root.add(t);
  }

  function addPick(obj, kind, id) {
    obj.traverse(function (o) { if (o.isMesh || o.isSprite) { o.userData.pick = { kind: kind, id: id }; } });
    obj.userData.pick = { kind: kind, id: id };
    pickables.push(obj);
    return obj;
  }

  /* ---------- department pod ---------- */
  function buildPod(d, x, z, people) {
    var color = new THREE.Color(d.color);
    var g = new THREE.Group();
    g.position.set(x, 0, z);

    var pad = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.1, 3.0),
      new THREE.MeshStandardMaterial({ color: color, transparent: true, opacity: 0.22, emissive: color, emissiveIntensity: 0.55 }));
    pad.position.y = 0.05;
    g.add(pad);

    var desk = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x1b1b27, roughness: 0.7 }));
    desk.position.set(0, 0.62, -0.55);
    g.add(desk);
    var legMat = new THREE.MeshStandardMaterial({ color: 0x14141d });
    [-1.35, 1.35].forEach(function (lx) {
      var leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.7), legMat);
      leg.position.set(lx, 0.31, -0.55);
      g.add(leg);
    });
    var monitor = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x0a0a12, emissive: color, emissiveIntensity: 0.9 }));
    monitor.position.set(0, 1.0, -0.72);
    g.add(monitor);

    var label = labelSprite(d.name, { w: 700, h: 150, size: 66, color: '#ffffff', bg: 'rgba(9,9,14,0.82)', border: d.color, scale: 2.45 });
    label.position.set(0, 3.55, 0.15);
    g.add(label);

    people.forEach(function (p, i) {
      var av = buildAvatar(p, i);
      var n = people.length;
      var ox = (n === 1 ? 0 : (-1.25 + (2.5 * i / (n - 1))));
      var hx = x + ox, hz = z + 0.95;
      av.position.set(hx, 0, hz);
      var w = {
        person: p, home: { x: hx, z: hz }, g: av, state: 'idle',
        waitUntil: 0, speed: 1.0 + Math.random() * 0.5, talkUntil: 0,
        bubble: null, bubbleUntil: 0, target: { x: hx, z: hz }
      };
      av.userData.walker = w;
      walkers.push(w);
      root.add(av);
    });
    zoneMap[d.id] = { x: x, z: z };

    root.add(addPick(g, 'dept', d.id));
    return g;
  }

  /* ---------- avatar ---------- */
  function buildAvatar(p, idx) {
    var g = new THREE.Group();
    var color = new THREE.Color(C.deptColor(p.dept));
    var body = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.62, 4, 12),
      new THREE.MeshStandardMaterial({ color: color, roughness: 0.55, metalness: 0.15, emissive: color, emissiveIntensity: 0.18 }));
    body.position.y = 0.66;
    g.add(body);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14),
      new THREE.MeshStandardMaterial({ color: 0xe6c39a, roughness: 0.75 }));
    head.position.y = 1.24;
    g.add(head);

    var hair = new THREE.Mesh(new THREE.SphereGeometry(0.245, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x16121a, roughness: 0.9 }));
    hair.position.y = 1.26;
    g.add(hair);

    var ringColor = new THREE.Color(C.AVAIL[p.availability] ? C.AVAIL[p.availability].color : '#7d7689');
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 24),
      new THREE.MeshStandardMaterial({ color: ringColor, emissive: ringColor, emissiveIntensity: 1.6 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    g.add(ring);

    var shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    g.add(shadow);

    var lbl = labelSprite(p.name, { w: 420, h: 120, size: 58, color: '#ffffff', bg: 'rgba(9,9,14,0.8)', border: C.deptColor(p.dept), scale: 1.62 });
    lbl.position.y = 1.9 + ((idx || 0) % 2 ? 0.32 : 0);
    g.add(lbl);

    g.userData.baseY = 0;
    return addPick(g, 'person', p.id);
  }

  /* ---------- reception ---------- */
  function buildReception() {
    var g = new THREE.Group();
    g.position.set(12.8, 0, 6.6);
    var desk = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.0, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x1d1d29, roughness: 0.6, metalness: 0.2 }));
    desk.position.y = 0.5;
    g.add(desk);
    var top = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x2a2a3a, emissive: 0x68e4ed, emissiveIntensity: 0.25 }));
    top.position.y = 1.05;
    g.add(top);
    var sign = labelSprite('الاستقبال / Reception', { w: 700, h: 130, size: 58, color: '#ffffff', bg: 'rgba(9,9,14,0.75)', border: '#68e4ed', scale: 3.4 });
    sign.position.set(0, 2.5, 0);
    g.add(sign);
    var plant = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 10),
      new THREE.MeshStandardMaterial({ color: 0x232331 }));
    plant.position.set(-2.6, 0.25, 0.2);
    g.add(plant);
    var leaves = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x2f6b4a, roughness: 0.9 }));
    leaves.position.set(-2.6, 0.85, 0.2);
    g.add(leaves);
    root.add(addPick(g, 'reception', 'reception'));
  }

  /* ---------- meeting room ---------- */
  function buildMeetingRoom() {
    var g = new THREE.Group();
    g.position.set(12.8, 0, -6.2);
    var glassMat = new THREE.MeshStandardMaterial({ color: 0x68e4ed, transparent: true, opacity: 0.13, roughness: 0.1, metalness: 0.4 });
    var w = 5.2, dpt = 5.0;
    [[0, -dpt / 2, w, 0.1], [0, dpt / 2, w, 0.1]].forEach(function (b) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(b[2], 2.2, 0.08), glassMat);
      m.position.set(b[0], 1.1, b[1]);
      g.add(m);
    });
    [-w / 2, w / 2].forEach(function (x) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, dpt), glassMat);
      m.position.set(x, 1.1, 0);
      g.add(m);
    });
    var table = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 1.6),
      new THREE.MeshStandardMaterial({ color: 0x20202e, roughness: 0.5 }));
    table.position.y = 0.78;
    g.add(table);
    [[-1.3, -1.0], [1.3, -1.0], [-1.3, 1.0], [1.3, 1.0]].forEach(function (p) {
      var ch = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 12),
        new THREE.MeshStandardMaterial({ color: 0x8b7bff, emissive: 0x8b7bff, emissiveIntensity: 0.3 }));
      ch.position.set(p[0], 0.5, p[1]);
      g.add(ch);
    });
    var lbl = labelSprite('غرفة الاجتماعات / Meeting', { w: 780, h: 130, size: 54, color: '#ffffff', bg: 'rgba(9,9,14,0.78)', border: '#8b7bff', scale: 3.6 });
    lbl.position.set(0, 2.7, 0);
    g.add(lbl);
    root.add(addPick(g, 'meeting', 'meeting'));
  }

  /* ---------- task board ---------- */
  function boardTexture() {
    var w = 1024, h = 512;
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#12121c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ff4d9d';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 46px Cairo, sans-serif';
    ctx.fillText('لوحة المهام / Task board', w / 2, 62);

    var tasks = C.visibleTasks();
    var colW = (w - 80) / 4;
    C.STATUS_ORDER.forEach(function (st, i) {
      var x = 40 + i * colW;
      var list = tasks.filter(function (t) { return t.status === st; });
      var s = C.STATUS[st];
      ctx.fillStyle = s.color;
      ctx.fillRect(x + 6, 92, colW - 16, 8);
      ctx.font = '700 34px Cairo, sans-serif';
      ctx.fillStyle = s.color;
      ctx.textAlign = 'center';
      ctx.fillText(s.ar + '  ' + list.length, x + colW / 2 - 4, 136);
      ctx.textAlign = 'right';
      ctx.font = '400 26px Cairo, sans-serif';
      ctx.fillStyle = '#ded7e3';
      list.slice(0, 5).forEach(function (t, j) {
        var y = 186 + j * 58;
        var title = t.title.length > 22 ? t.title.slice(0, 21) + '…' : t.title;
        ctx.fillText('• ' + title, x + colW - 18, y);
      });
      if (list.length > 6) {
        ctx.fillStyle = '#8d8695';
        ctx.fillText('+ ' + (list.length - 5), x + colW - 18, 186 + 5 * 58);
      }
    });
    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  function buildBoard() {
    var g = new THREE.Group();
    g.position.set(-5.0, 3.05, -11.25);
    var panel = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.5, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x15151f, roughness: 0.8 }));
    g.add(panel);
    var face = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 4.1),
      new THREE.MeshBasicMaterial({ map: boardTexture() }));
    face.position.z = 0.09;
    g.add(face);
    root.add(addPick(g, 'board', 'board'));
  }

  /* ---------- build all ---------- */
  /* grid يتولّد تلقائيًا: 4 أعمدة × 3 صفوف = 12 إدارة، وبيزيد لو زادت الإدارات */
  var PODS = (function () {
    var cols = 3, rows = 4, out = [], x0 = -7.2, dx = 7.2, z0 = -8.4, dz = 5.6;
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) out.push([x0 + c * dx, z0 + r * dz]);
    return out;
  })();
  function visibleDepts() {
    var role = S().settings.role;
    if (role === 'client') {
      var proj = S().settings.clientProjectId, allowed = {};
      S().tasks.forEach(function (t) { if (t.project === proj) allowed[t.dept] = 1; });
      var list = S().departments.filter(function (d) { return allowed[d.id]; });
      return list.length ? list : S().departments.slice(0, 1);
    }
    if (role === 'team' && S().settings.teamMemberId) {
      var me = C.person(S().settings.teamMemberId);
      if (me) {
        var mine = S().departments.filter(function (d) { return d.id === me.dept; });
        if (mine.length) return mine;
      }
    }
    return S().departments;
  }

  function buildScene() {
    if (root) { root.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); scene.remove(root); }
    root = new THREE.Group();
    scene.add(root);
    pickables = [];
    hovered = null;
    walkers = [];
    zoneMap = {};
    buildRoom();
    buildReception();
    buildMeetingRoom();
    buildBoard();
    visibleDepts().slice(0, PODS.length).forEach(function (d, i) {
      buildPod(d, PODS[i][0], PODS[i][1], C.peopleOf(d.id));
    });
  }

  /* ---------- camera ---------- */
  function updateCamera(force) {
    var sway = (cam.userZoom || REDUCE_MOTION) ? 0 : Math.sin(performance.now() / 11000) * 0.07;
    cam.az += ((cam.dAz + sway) - cam.az) * (force ? 1 : 0.075);
    cam.pol += (cam.dPol - cam.pol) * (force ? 1 : 0.12);
    cam.dist += (cam.dDist - cam.dist) * (force ? 1 : 0.12);
    cam.tx += (cam.dtx - cam.tx) * (force ? 1 : 0.12);
    cam.ty += (cam.dty - cam.ty) * (force ? 1 : 0.12);
    cam.tz += (cam.dtz - cam.tz) * (force ? 1 : 0.12);
    var sp = Math.sin(cam.pol), cp = Math.cos(cam.pol);
    camera.position.set(
      cam.tx + cam.dist * sp * Math.sin(cam.az),
      cam.ty + cam.dist * cp,
      cam.tz + cam.dist * sp * Math.cos(cam.az)
    );
    camera.lookAt(cam.tx, cam.ty, cam.tz);
  }
  function focusOn(x, z, dist) {
    cam.dtx = x; cam.dty = 1.0; cam.dtz = z;
    cam.dDist = dist || 18;
    cam.dPol = 0.8;
  }
  function resetCam() {
    cam.userZoom = false;
    cam.dAz = -0.78; cam.dPol = 0.74; cam.dtx = 0.8; cam.dty = 0.6; cam.dtz = -1.6;
    resize();
  }

  /* ---------- interaction ---------- */
  var ray = null, pointer = null;
  function pickAt(clientX, clientY) {
    if (!renderer || !camera) return null;
    var rect = canvasEl.getBoundingClientRect();
    pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    var hits = ray.intersectObjects(pickables, true);
    for (var i = 0; i < hits.length; i++) {
      var o = hits[i].object;
      while (o && !o.userData.pick) o = o.parent;
      if (o && o.userData.pick) return { pick: o.userData.pick, object: o };
    }
    return null;
  }
  function wire() {
    var el = canvasEl;
    el.addEventListener('pointerdown', function (e) {
      if (e.isPrimary === false) return;
      drag = { x: e.clientX, y: e.clientY, moved: 0, az: cam.dAz, pol: cam.dPol, id: e.pointerId };
      el.setPointerCapture && el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', function (e) {
      if (drag && drag.id === e.pointerId) {
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.moved += Math.abs(dx) + Math.abs(dy);
        cam.dAz = drag.az - dx * 0.006;
        cam.dPol = Math.max(0.35, Math.min(1.35, drag.pol - dy * 0.004));
        return;
      }
      if (e.pointerType === 'mouse') {
        var hit = pickAt(e.clientX, e.clientY);
        el.style.cursor = hit ? 'pointer' : 'grab';
        setHover(hit && hit.pick.kind === 'person' ? hit.object : null);
      }
    });
    el.addEventListener('pointerup', function (e) {
      if (!drag || drag.id !== e.pointerId) return;
      var moved = drag.moved;
      drag = null;
      if (moved < 8) {
        var hit = pickAt(e.clientX, e.clientY);
        if (hit) handlePick(hit.pick, hit.object);
      }
    });
    el.addEventListener('pointercancel', function () { drag = null; });
    el.addEventListener('wheel', function (e) {
      e.preventDefault();
      cam.userZoom = true;
      cam.dDist = Math.max(13, Math.min(70, cam.dDist + (e.deltaY > 0 ? 2.6 : -2.6)));
    }, { passive: false });
    /* pinch */
    var pts = {};
    el.addEventListener('pointerdown', function (e) { pts[e.pointerId] = e; }, true);
    el.addEventListener('pointermove', function (e) {
      pts[e.pointerId] = e;
      var ids = Object.keys(pts);
      if (ids.length === 2) {
        var a = pts[ids[0]], b = pts[ids[1]];
        var d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        if (pinch) { cam.userZoom = true; cam.dDist = Math.max(13, Math.min(70, cam.dDist - (d - pinch) * 0.06)); }
        pinch = d;
      }
    }, true);
    el.addEventListener('pointerup', function (e) { delete pts[e.pointerId]; if (Object.keys(pts).length < 2) pinch = null; }, true);
    el.addEventListener('pointerleave', function () { pinch = null; });
  }
  function setHover(obj) {
    if (hovered === obj) return;
    if (hovered) hovered.scale.setScalar(1);
    hovered = obj;
    if (hovered) hovered.scale.setScalar(1.1);
  }
  function handlePick(hit, obj) {
    if (hit.kind === 'person') {
      window.OfficePanels.person(hit.id);
      var wp = new THREE.Vector3();
      obj.getWorldPosition(wp);
      focusOn(wp.x, wp.z, 13);
    }
    else if (hit.kind === 'dept') {
      window.OfficePanels.dept(hit.id);
      var idx = S().departments.findIndex(function (d) { return d.id === hit.id; });
      if (idx >= 0 && PODS[idx]) focusOn(PODS[idx][0], PODS[idx][1], 17);
    }
    else if (hit.kind === 'reception') { window.OfficePanels.reception(); focusOn(6.2, 2.6, 13); }
    else if (hit.kind === 'meeting') { window.OfficePanels.meeting(); focusOn(9.3, -5.2, 13); }
    else if (hit.kind === 'board') { window.OfficePanels.board(); focusOn(-4.4, -7.6, 14); }
  }

  /* ---------- lifecycle ---------- */
  /* adaptive quality: لو الفريمات ضعيفة، ننزّل دقة الرسم مرة واحدة */
  var fpsWin = { n: 0, t0: 0, done: false };
  function watchFps(now) {
    if (fpsWin.done || !renderer) return;
    if (!fpsWin.t0) { fpsWin.t0 = now; return; }
    fpsWin.n++;
    if (now - fpsWin.t0 > 2500) {
      var fps = fpsWin.n / ((now - fpsWin.t0) / 1000);
      fpsWin.done = true;
      if (fps < 26 && renderer.getPixelRatio() > 1) {
        renderer.setPixelRatio(1);
        renderer.setSize(stageEl.clientWidth, stageEl.clientHeight, false);
      }
    }
  }
  function animate() {
    if (disposed) return;
    raf = requestAnimationFrame(animate);
    if (document.hidden) return;
    watchFps(performance.now());
    updateCamera(false);
    var now = performance.now();
    var t = now / 1000;
    var dt = lastFrame ? Math.min(0.08, (now - lastFrame) / 1000) : 0.016;
    lastFrame = now;
    updateWalkers(t, dt);
    renderer.render(scene, camera);
  }

  /* ---------- walking & interaction ---------- */
  var CHAT = ['تمام، شفت الملاحظات', 'هبعتلك النسخة بعد شوية', 'المراجعة محتاجة تعديل صغير', 'الملف جاهز عندي', 'نبدأ بكرة الصبح؟', 'اتفقنا'];
  function zones() {
    return {
      reception: { x: 6.2, z: 2.6 },
      meeting: { x: 9.3, z: -5.2 },
      board: { x: -4.4, z: -7.6 }
    };
  }
  function deskOf(deptId, Z) {
    var z = zoneMap[deptId];
    return z ? { x: z.x, z: z.z + 1.6 } : Z.board;
  }
  function podClear(p) {
    /* يبعد نقطة المسار عن بودات الأقسام عشان محدش يعدي فوق مكتب */
    var best = null, bestD = 1e9;
    PODS.forEach(function (pp) {
      var dx = p.x - pp[0], dz = p.z - pp[1];
      var d = Math.sqrt(dx * dx + dz * dz);
      if (d < bestD) { bestD = d; best = pp; }
    });
    if (best && bestD < 2.9) {
      var ang = Math.atan2(p.z - best[1], p.x - best[0]) || Math.random() * 6.28;
      var r = 2.9 + Math.random() * 0.8;
      p.x = best[0] + Math.cos(ang) * r;
      p.z = best[1] + Math.sin(ang) * r;
    }
    p.x = Math.max(-16.0, Math.min(16.0, p.x));
    p.z = Math.max(-11.2, Math.min(11.4, p.z));
    return p;
  }
  function walkTo(w, target, speed) {
    var from = { x: w.g.position.x, z: w.g.position.z };
    w.target = { x: target.x, z: target.z };
    var dx = target.x - from.x, dz = target.z - from.z;
    var d = Math.sqrt(dx * dx + dz * dz);
    w.path = [];
    if (d > 2.2) {
      /* مسار منحني: نقطة في النص بإزاحة عمودية عشوائية */
      var bend = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 1.5);
      var mx = from.x + dx * (0.35 + Math.random() * 0.3);
      var mz = from.z + dz * (0.35 + Math.random() * 0.3);
      var len = Math.max(d, 0.001);
      mx += (-dz / len) * bend;
      mz += (dx / len) * bend;
      w.path.push(podClear({ x: mx, z: mz }));
    }
    w.state = 'walk';
    w.nextPause = 0;
    if (speed) w.speed = speed;
  }
  function dropBubble(w) {
    if (!w || !w.bubble) return;
    try {
      w.g.remove(w.bubble);
      if (w.bubble.material) { if (w.bubble.material.map) w.bubble.material.map.dispose(); w.bubble.material.dispose(); }
    } catch (e) {}
    w.bubble = null;
  }
  function say(w, text) {
    if (!w || !w.g || !labelSprite) return;
    try {
      dropBubble(w);
      var short = String(text || '').slice(0, 46);
      var sp = labelSprite(short, { w: 640, h: 120, size: 46, color: '#ffffff', bg: 'rgba(9,9,14,0.92)', border: '#68e4ed', scale: 2.0 });
      sp.position.set(0, 2.35, 0);
      w.g.add(sp);
      w.bubble = sp;
      w.bubbleUntil = performance.now() / 1000 + 3;
    } catch (e) {}
  }
  function pickTarget(w, Z) {
    var av = w.person.availability;
    if (av === 'busy' || av === 'away') { walkTo(w, w.home, 0.9); return; }
    var r = Math.random();
    var opts;
    if (r < 0.34) opts = [w.home, w.home];
    else if (r < 0.5) opts = [Z.board];                 /* يقف يقرا لوحة المهام */
    else if (r < 0.66) opts = [Z.meeting, Z.reception];
    else opts = [w.home, Z.reception, Z.meeting, Z.board];
    walkTo(w, opts[Math.floor(Math.random() * opts.length)], 0.85 + Math.random() * 0.8);
  }
  function updateWalkers(t, dt) {
    if (document.hidden) return;
    var Z = zones();
    walkers.forEach(function (w, i) {
      var av = w.g;
      if (w.bubble && t > w.bubbleUntil) dropBubble(w);
      if (w.state === 'talk') {
        if (t > w.talkUntil) {
          w.state = 'idle';
          w.waitUntil = t + 0.4;
          w.noTalk = t + 9;
          var zz = zones();
          var away = [w.home, zz.reception, zz.meeting, zz.board];
          walkTo(w, away[Math.floor(Math.random() * away.length)], 0.9 + Math.random() * 0.6);
        }
        return;
      }
      if (w.state === 'walk') {
        if (w.pauseUntil && t < w.pauseUntil) {
          av.position.y = Math.sin(t * 2 + i) * 0.015;
          av.rotation.z *= 0.9;
          return;
        }
        if (!w.nextPause) w.nextPause = t + 1.5 + Math.random() * 3;
        if (t > w.nextPause && Math.random() < 0.25) {
          w.pauseUntil = t + 0.35 + Math.random() * 0.8;
          w.nextPause = 0;
          return;
        }
        var wp = (w.path && w.path.length) ? w.path[0] : w.target;
        var dx = wp.x - av.position.x, dz = wp.z - av.position.z;
        var d = Math.sqrt(dx * dx + dz * dz);
        if (d < 0.28) {
          if (w.path && w.path.length > 1) { w.path.shift(); return; }
          w.state = 'idle';
          w.waitUntil = t + 1.6 + Math.random() * 5;
          w.path = [];
          av.position.y = 0; av.rotation.z = 0;
        } else {
          var near = (w.path && w.path.length > 1) ? 0.75 : 1;
          var step = Math.min(d, w.speed * near * dt);
          av.position.x += dx / d * step;
          av.position.z += dz / d * step;
          var ang = Math.atan2(dx, dz);
          var cur = av.rotation.y;
          var diff = ((ang - cur + Math.PI) % (Math.PI * 2)) - Math.PI;
          av.rotation.y = cur + diff * Math.min(1, dt * 5);
          av.position.y = Math.abs(Math.sin(t * 7 + i)) * 0.05;
          av.rotation.z = Math.sin(t * 7 + i) * 0.035;
        }
        return;
      }
      av.position.y = Math.sin(t * 1.4 + i * 0.7) * 0.02;
      if (w.gatherFace && t < w.gatherUntil) {
        var gx = w.gatherFace.x - av.position.x, gz = w.gatherFace.z - av.position.z;
        if (gx * gx + gz * gz > 0.04) {
          var gang = Math.atan2(gx, gz);
          var gcur = av.rotation.y;
          var gdiff = ((gang - gcur + Math.PI) % (Math.PI * 2)) - Math.PI;
          av.rotation.y = gcur + gdiff * Math.min(1, dt * 3);
        }
        if (t > w.waitUntil) w.waitUntil = t + 1.2;
        return;
      }
      if (t > w.waitUntil) pickTarget(w, Z);
    });
    for (var a = 0; a < walkers.length; a++) {
      for (var b = a + 1; b < walkers.length; b++) {
        var A = walkers[a], B = walkers[b];
        if (A.state === 'talk' || B.state === 'talk') continue;
        if ((A.noTalk && t < A.noTalk) || (B.noTalk && t < B.noTalk)) continue;
        var ddx = A.g.position.x - B.g.position.x, ddz = A.g.position.z - B.g.position.z;
        if (ddx * ddx + ddz * ddz < 1.05) {
          A.state = 'talk'; B.state = 'talk';
          A.talkUntil = B.talkUntil = t + 2.2 + Math.random() * 1.6;
          A.g.rotation.y = Math.atan2(-ddx, -ddz);
          B.g.rotation.y = Math.atan2(ddx, ddz);
          if (Math.random() < 0.6) say(A, CHAT[Math.floor(Math.random() * CHAT.length)]);
          if (Math.random() < 0.35) { B.talkUntil += 0.6; setTimeout(function () { if (B && B.state === 'talk') say(B, CHAT[Math.floor(Math.random() * CHAT.length)]); }, 900); }
        }
      }
    }
  }
  function react(actorName, kind, text) {
    if (!ready || !walkers.length) return;
    var Z = zones();
    var w = walkers.filter(function (x) { return x.person.name === actorName; })[0];
    if (!w) return;
    var target;
    if (kind === 'task') target = Z.board;
    else if (kind === 'handoff') target = deskOf('quality', Z);
    else if (kind === 'approval') target = deskOf('mgmt', Z);
    else if (kind === 'build') target = deskOf('dev', Z);
    else target = Z.reception;
    walkTo(w, target, 1.7);
    w.waitUntil = 0;
    say(w, text);
    /* تفاعل حقيقي مبني على الحدث: الزملاء القريبين بيتجمعوا حوالين صاحب الحدث ويبصّوا عليه */
    var now = performance.now() / 1000;
    w.gatherUntil = now + 11;
    w.gatherCenter = { x: target.x, z: target.z };
    walkers.forEach(function (o) {
      if (o === w) return;
      var dx = o.g.position.x - target.x, dz = o.g.position.z - target.z;
      var d = Math.sqrt(dx * dx + dz * dz);
      if (d > 9) return;
      var ang = Math.atan2(dz, dx) + (Math.random() - 0.5) * 0.7;
      var r = 1.5 + Math.random() * 0.9;
      walkTo(o, { x: target.x + Math.cos(ang) * r, z: target.z + Math.sin(ang) * r }, 1.05 + Math.random() * 0.5);
      o.gatherFace = { x: target.x, z: target.z };
      o.gatherUntil = now + 11;
    });
  }

  function resize() {
    if (!renderer || !stageEl) return;
    var w = stageEl.clientWidth, h = stageEl.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!cam.userZoom) {
      var fit = 31 * Math.max(1, 1.15 / Math.max(camera.aspect, 0.35));
      cam.dDist = fit;
      if (!ready) cam.dist = fit;
    }
  }

  function init() {
    stageEl = document.getElementById('stage');
    canvasEl = document.getElementById('scene');
    return import(THREE_URL).then(function (mod) {
      THREE = mod;
      if (disposed) return;
      renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: window.devicePixelRatio < 1.5, alpha: false, powerPreference: 'high-performance' });
      var MAXDPR = (window.innerWidth < 760) ? 1.25 : 1.6;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAXDPR));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.setClearColor(0x05060a, 1);

      scene = new THREE.Scene();
      scene.fog = new THREE.Fog(0x05060a, 62, 108);
      camera = new THREE.PerspectiveCamera(46, 1, 0.1, 200);
      ray = new THREE.Raycaster();
      pointer = new THREE.Vector2();

      scene.add(new THREE.AmbientLight(0x9aa9cc, 2.0));
      var dir = new THREE.DirectionalLight(0xffffff, 2.6);
      dir.position.set(10, 18, 12);
      scene.add(dir);

      buildScene();
      wire();
      resize();
      if (window.ResizeObserver) new ResizeObserver(resize).observe(stageEl);
      else window.addEventListener('resize', resize);
      updateCamera(true);
      animate();
      ready = true;
      var load = document.getElementById('stageLoading');
      if (load) load.style.display = 'none';
      window.Office3D.ready = true;
    });
  }

  function sync() {
    if (!ready) return;
    buildScene();
  }
  function show() { if (renderer) { resize(); } }
  function dispose() {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    if (renderer) renderer.dispose();
  }

  window.Office3D = {
    init: init, sync: sync, show: show, dispose: dispose, ready: false, react: react, walkers: function () { return walkers; },
    focus: focusOn, reset: resetCam,
    zoom: function (dir) { cam.userZoom = true; cam.dDist = Math.max(13, Math.min(70, cam.dDist + dir)); }
  };
})();
