/* ZAYRO VIRTUAL HQ 2.0 — ENTERPRISE EDITION build.
   Runs from the repo root:
     OFFICE_PASS='…' node scripts/office-hq2.mjs
   Decrypts the inner app from office/index.html, applies the HQ 2.0 upgrade
   (identity layer, 10 zones on one floor, first-person camera, HQ dashboard,
   analytics view), re-encrypts with the same passcode, syncs src.enc and bumps
   the service worker version. Safe to re-run: exits if the build is present. */
import fs from 'fs';
import crypto from 'crypto';
import { unz, gz, detIv, writeIfChanged } from './office-src-codec.mjs';

const pw = process.env.OFFICE_PASS;
if (!pw) { console.error('OFFICE_PASS is required (office passcode)'); process.exit(1); }

const read = (p) => fs.readFileSync(p, 'utf8');
const h0 = read('office/index.html');
const SALT = Buffer.from(h0.match(/SALT=B\("([^"]+)"\)/)[1], 'base64');
const ITER = Number(h0.match(/ITER=(\d+)/)[1]);
const IV = Buffer.from(h0.match(/IV=B\("([^"]+)"\)/)[1], 'base64');
const CT = Buffer.from(h0.match(/CT=B\("([^"]+)"\)/)[1], 'base64');
const key = crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256');
const d = crypto.createDecipheriv('aes-256-gcm', key, IV);
d.setAuthTag(CT.subarray(CT.length - 16));
let h = Buffer.concat([d.update(CT.subarray(0, CT.length - 16)), d.final()]).toString('utf8');

if (h.includes('id="hq2css"')) { console.log('HQ 2.0 already applied'); process.exit(0); }

const CSS = read('scripts/hq2/hq2.css');
const JS = read('scripts/hq2/hq2.js');
const log = [];

function sub(oldText, newText) {
  const n = h.split(oldText).length - 1;
  if (n !== 1) { console.error('anchor count ' + n + ': ' + JSON.stringify(oldText.slice(0, 80))); process.exit(1); }
  h = h.replace(oldText, newText);
  log.push(oldText.slice(0, 46).replace(/\n/g, ' '));
}

function replaceFunc(name, body) {
  const start = h.indexOf('  function ' + name + '(');
  if (start < 0) { console.error('function not found: ' + name); process.exit(1); }
  let i = h.indexOf('{', start), depth = 0, j = i;
  while (j < h.length) {
    if (h[j] === '{') depth++;
    else if (h[j] === '}') { depth--; if (depth === 0) break; }
    j++;
  }
  h = h.slice(0, start) + body.trimEnd() + h.slice(j + 1);
  log.push('func ' + name);
}

/* ------------------------------------------------------------------ 3D: zones */
sub(`    inside:   { az: -0.30, pol: 1.02, dist: 24, tx: 1.2, ty: 1.5, tz: -1.0 }
  };`,
`    inside:   { az: -0.30, pol: 1.02, dist: 24, tx: 1.2, ty: 1.5, tz: -1.0 }
  };

  /* ---------- v2: طابق واحد كبير · 10 مناطق وظيفية ---------- */
  var FLOOR = { w: 64, d: 40, hx: 32, hz: 20 };
  var ZONES = [
    { id: 'lobby',       no: '01', ar: 'الاستقبال',         en: 'MAIN LOBBY',         x: -25.6, z: -10, depts: ['security'],              color: '#00D5FF' },
    { id: 'executive',   no: '02', ar: 'الإدارة المركزية',  en: 'EXECUTIVE OFFICE',   x: -12.8, z: -10, depts: ['mgmt'],                  color: '#A855F7' },
    { id: 'operations',  no: '03', ar: 'مركز العمليات',     en: 'OPERATIONS CENTER',  x: 0,     z: -10, depts: ['qa', 'risk', 'archive'],   color: '#FFB020' },
    { id: 'projects',    no: '04', ar: 'إدارة المشاريع',    en: 'PROJECT MANAGEMENT', x: 12.8,  z: -10, depts: ['products'],              color: '#2BE39A' },
    { id: 'development', no: '05', ar: 'البرمجة والتطوير',  en: 'DEVELOPMENT',        x: 25.6,  z: -10, depts: ['dev', 'it'],              color: '#5B8CFF' },
    { id: 'creative',    no: '06', ar: 'التصميم والجرافيك', en: 'CREATIVE STUDIO',    x: -25.6, z: 10,  depts: ['content', 'language'],    color: '#FF7BD5' },
    { id: 'media',       no: '07', ar: 'إنتاج الفيديو',     en: 'MEDIA STUDIO',       x: -12.8, z: 10,  depts: ['publish'],               color: '#FF936D' },
    { id: 'marketing',   no: '08', ar: 'التسويق',           en: 'MARKETING',          x: 0,     z: 10,  depts: ['sales'],                 color: '#4DD0E1' },
    { id: 'finance',     no: '09', ar: 'المالية',           en: 'FINANCE',            x: 12.8,  z: 10,  depts: [],                        color: '#FFD166' },
    { id: 'conference',  no: '10', ar: 'الاجتماعات',        en: 'CONFERENCE ROOM',    x: 25.6,  z: 10,  depts: ['training'],              color: '#7EE787' }
  ];
  function Z(id) {
    for (var i = 0; i < ZONES.length; i++) if (ZONES[i].id === id) return ZONES[i];
    return ZONES[0];
  }
  function zonePods(z) {
    var n = z.depts.length, out = [];
    if (n === 0) return out;
    if (n === 1) out.push([z.x, z.z - 1.6]);
    else if (n === 2) out.push([z.x - 3.0, z.z - 2.2], [z.x + 3.0, z.z - 2.2]);
    else out.push([z.x - 3.1, z.z - 5.2], [z.x + 3.1, z.z - 5.2], [z.x, z.z + 3.4]);
    return out;
  }`);

sub(`  var PODS = (function () {
    var cols = 3, rows = 4, out = [], x0 = -10.4, dx = 10.4, z0 = -12.0, dz = 8.0;
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) out.push([x0 + c * dx, z0 + r * dz]);
    out.push([-17.0, 12.0]);
    return out;
  })();`,
`  var PODS = (function () {
    var out = [];
    ZONES.forEach(function (z) { zonePods(z).forEach(function (p) { out.push(p); }); });
    return out;
  })();`);

replaceFunc('buildRoom', `  function buildRoom() {
    var W = FLOOR.w, D = FLOOR.d, HX = FLOOR.hx, HZ = FLOOR.hz;
    var floor = new THREE.Mesh(
      new THREE.PlaneGeometry(W, D),
      new THREE.MeshStandardMaterial({ color: 0x0B1526, roughness: 0.9, metalness: 0.06 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    root.add(floor);

    var base = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.4, D + 0.6),
      new THREE.MeshStandardMaterial({ color: 0x060C18, roughness: 1 }));
    base.position.y = -0.21;
    root.add(base);

    /* شبكة أرضية بمساحة الأرضية بالظبط */
    var gp = [];
    for (var gx = -HX; gx <= HX; gx += 2) gp.push(gx, 0.012, -HZ, gx, 0.012, HZ);
    for (var gz = -HZ; gz <= HZ; gz += 2) gp.push(-HX, 0.012, gz, HX, 0.012, gz);
    var gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
    var grid = new THREE.LineSegments(gGeo, new THREE.LineBasicMaterial({ color: 0x1E3A57, transparent: true, opacity: 0.7 }));
    root.add(grid);

    var wallMat = new THREE.MeshStandardMaterial({ color: 0x0C1526, roughness: 0.9, metalness: 0.1 });
    var back = new THREE.Mesh(new THREE.BoxGeometry(W - 1, 7, 0.3), wallMat);
    back.position.set(0, 3.5, -HZ + 0.4);
    root.add(back);
    var left = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7, D - 0.6), wallMat);
    left.position.set(-HX + 0.6, 3.5, 0);
    root.add(left);
    var right = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7, D - 0.6), wallMat);
    right.position.set(HX - 0.6, 3.5, 0);
    root.add(right);

    var neonCyan = new THREE.Mesh(new THREE.BoxGeometry(W - 1.2, 0.1, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x00D5FF, emissive: 0x00D5FF, emissiveIntensity: 2.4 }));
    neonCyan.position.set(0, 0.12, -HZ + 0.55);
    root.add(neonCyan);
    var neonSide = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, D - 0.8),
      new THREE.MeshStandardMaterial({ color: 0xA855F7, emissive: 0xA855F7, emissiveIntensity: 2.2 }));
    neonSide.position.set(-HX + 0.75, 0.12, 0);
    root.add(neonSide);
    var neonSide2 = neonSide.clone();
    neonSide2.position.x = HX - 0.75;
    root.add(neonSide2);

    var t = labelSprite('ZAYRO VIRTUAL HQ', { w: 1024, h: 180, size: 92, color: '#EAF2FF', bg: 'rgba(8,13,25,0.82)', border: 'rgba(0,213,255,0.85)', scale: 11 });
    t.position.set(0, 5.6, -HZ + 0.75);
    root.add(t);
    var sub = labelSprite('NEXT-GENERATION DIGITAL COMPANY HEADQUARTERS', { w: 1024, h: 110, size: 38, color: '#7FE6FF', scale: 8 });
    sub.position.set(0, 4.1, -HZ + 0.75);
    root.add(sub);
  }`);

sub(`  /* ---------- build all ---------- */`,
`  /* ---------- v2: ألواح المناطق ---------- */
  function buildZones() {
    ZONES.forEach(function (z) {
      var col = new THREE.Color(z.color);
      var g = new THREE.Group();
      g.position.set(z.x, 0, z.z);

      var plate = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.08, 17.6),
        new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.15, emissive: col, emissiveIntensity: 0.45, roughness: 0.9 }));
      plate.position.y = 0.04;
      g.add(plate);

      var edgeMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.5, transparent: true, opacity: 0.85 });
      [[0, -8.8, 11.8, 0.12], [0, 8.8, 11.8, 0.12], [-5.9, 0, 0.12, 17.6], [5.9, 0, 0.12, 17.6]].forEach(function (b) {
        var m = new THREE.Mesh(new THREE.BoxGeometry(b[2], 0.1, b[3]), edgeMat);
        m.position.set(b[0], 0.09, b[1]);
        g.add(m);
      });

      var tag = labelSprite(z.no + ' · ' + z.ar, { w: 900, h: 170, size: 70, color: '#ffffff', bg: 'rgba(8,13,25,0.9)', border: z.color, scale: 6.4 });
      tag.position.set(0, 3.7, -8.2);
      g.add(tag);
      var tagEn = labelSprite(z.en, { w: 900, h: 110, size: 48, color: z.color, bg: 'rgba(8,13,25,0.78)', scale: 4.9 });
      tagEn.position.set(0, 2.65, -8.2);
      g.add(tagEn);

      root.add(addPick(g, 'zone', z.id));
    });
  }

  /* ---------- build all ---------- */`);

sub(`    buildRoom();
    buildReception();
    buildMeetingRoom();
    buildBoard();
    visibleDepts().slice(0, PODS.length).forEach(function (d, i) {
      buildPod(d, PODS[i][0], PODS[i][1], C.peopleOf(d.id));
    });`,
`    buildRoom();
    buildZones();
    buildReception();
    buildMeetingRoom();
    buildBoard();
    var vis = {};
    visibleDepts().forEach(function (d) { vis[d.id] = 1; });
    ZONES.forEach(function (z) {
      var pos = zonePods(z), k = 0;
      z.depts.forEach(function (did) {
        var d = C.dept(did);
        if (!d || !vis[d.id]) return;
        var p = pos[k] || [z.x, z.z];
        k++;
        buildPod(d, p[0], p[1], C.peopleOf(d.id));
      });
    });`);

sub('    g.position.set(18.2, 0, 10.4);', "    var LZ = Z('lobby');\n    g.position.set(LZ.x, 0, LZ.z + 4.8);");
sub('    g.position.set(18.2, 0, -10.4);', "    var CZ = Z('conference');\n    g.position.set(CZ.x, 0, CZ.z + 1.8);");
sub('    g.position.set(-5.0, 4.35, -15.5);', '    g.position.set(0, 4.35, -FLOOR.hz + 0.9);');

sub(`    else if (hit.kind === 'reception') { window.OfficePanels.reception(); focusOn(18.2, 10.4, 17); }
    else if (hit.kind === 'meeting') { window.OfficePanels.meeting(); focusOn(18.2, -10.4, 17); }
    else if (hit.kind === 'board') { window.OfficePanels.board(); focusOn(-5.0, -14.0, 16); }`,
`    else if (hit.kind === 'zone') {
      if (window.OfficePanels && window.OfficePanels.zone) window.OfficePanels.zone(hit.id);
      var zz = Z(hit.id);
      if (zz) focusOn(zz.x, zz.z, 30);
    }
    else if (hit.kind === 'reception') { window.OfficePanels.reception(); var rz = Z('lobby'); focusOn(rz.x, rz.z + 4.8, 17); }
    else if (hit.kind === 'meeting') { window.OfficePanels.meeting(); var mz = Z('conference'); focusOn(mz.x, mz.z + 1.8, 17); }
    else if (hit.kind === 'board') { window.OfficePanels.board(); focusOn(0, -FLOOR.hz + 2, 18); }`);

sub('    if (best && bestD < 3.6) {', '    if (best && bestD < 2.9) {');
sub('      var r = 3.6 + Math.random() * 0.9;', '      var r = 2.9 + Math.random() * 0.8;');
sub(`    p.x = Math.max(-21.4, Math.min(21.4, p.x));
    p.z = Math.max(-15.0, Math.min(15.2, p.z));`,
`    p.x = Math.max(-FLOOR.hx + 1.6, Math.min(FLOOR.hx - 1.6, p.x));
    p.z = Math.max(-FLOOR.hz + 1.6, Math.min(FLOOR.hz - 1.6, p.z));`);

sub(`    var W = 2 * (23 * ca + 16 * sa) * 1.10;
    var H = (2 * (16 * ca + 23 * sa) * Math.cos(pol) + 6 * Math.sin(pol) + 2) * 1.10;`,
`    var W = 2 * (FLOOR.hx * ca + FLOOR.hz * sa) * 1.10;
    var H = (2 * (FLOOR.hz * ca + FLOOR.hx * sa) * Math.cos(pol) + 7 * Math.sin(pol) + 2) * 1.10;`);

/* ------------------------------------------------------- first-person camera */
sub('  var camLast = 0;', `  var camLast = 0;

  /* ---------- v2: وضع التجول (أول شخص) ---------- */
  var fp = { on: false, x: 0, z: 16, yaw: Math.PI, pitch: -0.03, eye: 1.62, keys: {}, inx: 0, inz: 0, last: 0 };
  function clampFp() {
    fp.x = Math.max(-FLOOR.hx + 1.4, Math.min(FLOOR.hx - 1.4, fp.x));
    fp.z = Math.max(-FLOOR.hz + 1.4, Math.min(FLOOR.hz - 1.4, fp.z));
  }
  function updateFP() {
    var now = performance.now();
    var dt = fp.last ? Math.min(0.05, (now - fp.last) / 1000) : 0.016;
    fp.last = now;
    var k = fp.keys;
    var fwd = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0) - fp.inz;
    var side = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0) + fp.inx;
    var len = Math.hypot(fwd, side);
    if (len > 1) { fwd /= len; side /= len; }
    var speed = (k.shift ? 11 : 6.5) * dt;
    var sy = Math.sin(fp.yaw), cy = Math.cos(fp.yaw);
    fp.x += (sy * fwd + cy * side) * speed;
    fp.z += (cy * fwd - sy * side) * speed;
    clampFp();
    camera.position.set(fp.x, fp.eye, fp.z);
    var cp = Math.cos(fp.pitch);
    camera.lookAt(fp.x + sy * cp, fp.eye + Math.sin(fp.pitch), fp.z + cy * cp);
  }
  function enterFP(zoneId) {
    var z = zoneId ? Z(zoneId) : null;
    fp.on = true; fp.last = 0; fp.keys = {}; fp.inx = 0; fp.inz = 0;
    if (z) { fp.x = z.x; fp.z = z.z + 6.2; } else { fp.x = 0; fp.z = FLOOR.hz - 3; }
    fp.yaw = Math.PI; fp.pitch = -0.03;
    clampFp();
    if (camera) { camera.fov = 68; camera.updateProjectionMatrix(); }
    if (canvasEl) canvasEl.style.cursor = 'crosshair';
  }
  function exitFP() {
    fp.on = false; fp.inx = 0; fp.inz = 0;
    if (camera) { camera.fov = 46; camera.updateProjectionMatrix(); }
    if (canvasEl) canvasEl.style.cursor = 'grab';
    preset('overview');
  }
  window.addEventListener('keydown', function (e) {
    if (!fp.on) return;
    var k = String(e.key || '').toLowerCase();
    if (k === 'escape') { exitFP(); if (window.OfficeHQ && window.OfficeHQ.exitFP) window.OfficeHQ.exitFP(); return; }
    if (k === 'w' || k === 'a' || k === 's' || k === 'd' || k === 'shift' ||
        k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright') {
      fp.keys[k] = true;
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', function (e) {
    var k = String(e.key || '').toLowerCase();
    if (fp.keys[k]) fp.keys[k] = false;
  });`);

sub(`  function updateCamera(force) {
    var now = performance.now();`,
`  function updateCamera(force) {
    if (fp.on) { updateFP(); return; }
    var now = performance.now();`);

sub(`  function preset(name) {
    var p = PRESETS[name] || PRESETS.overview;`,
`  function preset(name) {
    if (fp.on) { fp.on = false; if (camera) { camera.fov = 46; camera.updateProjectionMatrix(); } if (canvasEl) canvasEl.style.cursor = 'grab'; }
    var p = PRESETS[name] || PRESETS.overview;`);

sub(`      if (e.isPrimary === false) return;
      drag = { x: e.clientX, y: e.clientY, moved: 0, az: cam.dAz, pol: cam.dPol, id: e.pointerId };`,
`      if (e.isPrimary === false) return;
      if (fp.on) {
        drag = { x: e.clientX, y: e.clientY, moved: 0, look: true, id: e.pointerId };
        el.setPointerCapture && el.setPointerCapture(e.pointerId);
        return;
      }
      drag = { x: e.clientX, y: e.clientY, moved: 0, az: cam.dAz, pol: cam.dPol, id: e.pointerId };`);

sub(`        drag.moved += Math.abs(dx) + Math.abs(dy);
        cam.dAz = drag.az - dx * 0.006;`,
`        drag.moved += Math.abs(dx) + Math.abs(dy);
        if (fp.on) {
          fp.yaw -= dx * 0.0034;
          fp.pitch = Math.max(-1.05, Math.min(1.05, fp.pitch - dy * 0.003));
          return;
        }
        cam.dAz = drag.az - dx * 0.006;`);

sub(`    el.addEventListener('wheel', function (e) {
      e.preventDefault();`,
`    el.addEventListener('wheel', function (e) {
      if (fp.on) return;
      e.preventDefault();`);

sub(`  window.Office3D = {
    init: init, sync: sync, show: show, dispose: dispose, ready: false, react: react, walkers: function () { return walkers; },`,
`  window.Office3D = {
    init: init, sync: sync, show: show, dispose: dispose, ready: false, react: react, walkers: function () { return walkers; },
    zones2: ZONES, zoneOf: Z, isFP: function () { return fp.on; },
    setMode: function (mode, zoneId) { if (mode === 'fp') enterFP(zoneId); else exitFP(); },
    fpMove: function (x, z) { fp.inx = Math.max(-1, Math.min(1, x || 0)); fp.inz = Math.max(-1, Math.min(1, z || 0)); },
    fpLook: function (dx, dy) { fp.yaw -= (dx || 0) * 0.0034; fp.pitch = Math.max(-1.05, Math.min(1.05, fp.pitch - (dy || 0) * 0.003)); },
    focusZone: function (id) { var z = Z(id); if (z) focusOn(z.x, z.z, 30); },`);

/* ---------------------------------------------------------------- HTML shell */
sub(`      <div class="brand-text">
        <strong id="brandName">ZAYRO CLIPS</strong>
        <span>المقر الافتراضي / Virtual Office</span>
      </div>`,
`      <div class="brand-text">
        <strong id="brandName">ZAYRO CLIPS</strong>
        <span>ZAYRO VIRTUAL HQ · <b class="hq-on">SYSTEM ONLINE</b></span>
      </div>`);

sub(`    <section class="view is-active" id="view-office">
      <div class="stage-wrap">`,
`    <section class="view is-active" id="view-office">
      <div class="hq-strip" id="hqStrip">
        <div class="hq-hero">
          <span class="hq-eyebrow">ZAYRO VIRTUAL HQ · ENTERPRISE EDITION</span>
          <h2>مركز التحكم الرئيسي <em>/ Central Control</em></h2>
          <p>طابق واحد · 10 مناطق وظيفية · كاميرا علوية وتجول داخلي · نفس بيانات المكتب الحقيقية.</p>
        </div>
        <div class="hq-kpis" id="hqKpis"></div>
      </div>
      <div class="hq-zone-nav" id="hqZoneNav" aria-label="مناطق المقر / HQ zones"></div>
      <div class="stage-wrap">`);

sub(`            <div class="hud-views" role="group" aria-label="زوايا الكاميرا / Camera views">`,
`            <div class="hq-cam-hud" role="group" aria-label="كاميرا / Camera">
              <button type="button" data-hqm="overview">نظرة عامة / Overview</button>
              <button type="button" data-hqm="iso">علوي / Isometric</button>
              <button type="button" data-hqm="fp">تجول / First person</button>
            </div>
            <div class="hud-views" role="group" aria-label="زوايا الكاميرا / Camera views">`);

sub(`          <div class="stage-loading" id="stageLoading">جاري بناء المقر…</div>`,
`          <div class="hq-fp-ui" id="hqFpUi" hidden>
            <div class="hq-joy" id="hqJoy"><i></i><span>حركة / Move</span></div>
            <div class="hq-fp-hint">WASD للحركة · اسحب للبص · Esc للخروج / WASD · drag to look · Esc to exit</div>
          </div>
          <div class="stage-loading" id="stageLoading">جاري بناء المقر…</div>`);

/* centre the orbit camera on the new floor and frame it a little tighter */
sub('    overview: { az: -0.62, pol: 0.66, dist: 58, tx: 1.0, ty: 0.6, tz: -0.5 },',
    '    overview: { az: -0.62, pol: 0.66, dist: 58, tx: 0, ty: 0.6, tz: 0 },');
sub('    cam.dAz = -0.78; cam.dPol = 0.74; cam.dtx = 0.8; cam.dty = 0.6; cam.dtz = -1.6;',
    '    cam.dAz = -0.78; cam.dPol = 0.74; cam.dtx = 0; cam.dty = 0.6; cam.dtz = 0;');

sub("var label = labelSprite(d.name, { w: 700, h: 150, size: 66, color: '#ffffff', bg: 'rgba(9,9,14,0.82)', border: d.color, scale: 2.45 });",
    "var label = labelSprite(d.name, { w: 700, h: 150, size: 66, color: '#ffffff', bg: 'rgba(9,9,14,0.86)', border: d.color, scale: 2.95 });");

sub('</head>', '<style id="hq2css">\n' + CSS + '\n</style>\n</head>');
sub('</html>', '<script id="hq2js">\n' + JS + '\n</script>\n</html>');

/* ------------------------------------------------------------------ re-encrypt */
const iv2 = detIv(crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256'), Buffer.from(h, 'utf8'));
const c2 = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync(pw, SALT, ITER, 32, 'sha256'), iv2);
const ct2 = Buffer.concat([c2.update(Buffer.from(h, 'utf8')), c2.final(), c2.getAuthTag()]);
const out = h0
  .replace(/IV=B\("[^"]+"\)/, 'IV=B("' + iv2.toString('base64') + '")')
  .replace(/CT=B\("[^"]+"\)/, 'CT=B("' + ct2.toString('base64') + '")')
  .replace(/<title>[^<]*<\/title>/, '<title>ZAYRO VIRTUAL HQ 2.0 — محمي</title>')
  .replace(/<div class="foot">[^<]*<\/div>/, '<div class="foot">ZAYRO VIRTUAL HQ 2.0 · ENTERPRISE EDITION · محمي</div>');
if (!out.includes(iv2.toString('base64'))) { console.error('encrypt failed'); process.exit(1); }
writeIfChanged('office/index.html', out);

/* -------------------------------------------------------------------- src.enc */
const env = JSON.parse(read('office/src.enc'));
const skey = crypto.pbkdf2Sync(pw, Buffer.from(env.salt, 'base64'), env.iter, 32, 'sha256');
const sd = crypto.createDecipheriv('aes-256-gcm', skey, Buffer.from(env.iv, 'base64'));
const sct = Buffer.from(env.ct, 'base64');
sd.setAuthTag(sct.subarray(sct.length - 16));
const B = JSON.parse(unz(Buffer.concat([sd.update(sct.subarray(0, sct.length - 16)), sd.final()])));
B['index.html'] = h;
B['hq2.css'] = CSS;
B['hq2.js'] = JS;
const iv3 = detIv(skey, gz(B));
const sc2 = crypto.createCipheriv('aes-256-gcm', skey, iv3);
const sct2 = Buffer.concat([sc2.update(gz(B)), sc2.final(), sc2.getAuthTag()]);
writeIfChanged('office/src.enc', JSON.stringify({ v: env.v, iter: env.iter, salt: env.salt, iv: iv3.toString('base64'), ct: sct2.toString('base64') }));

/* ----------------------------------------------------------------------- sw.js */
let sw = read('sw.js');
const cur = (sw.match(/const VERSION = "([^"]+)"/) || [])[1] || '';
const next = cur.replace(/-v(\d+)-/, (m, n) => '-v' + (Number(n) + 1) + '-');
sw = sw.replace(/const VERSION = "[^"]+"/, 'const VERSION = "' + next + '"');
fs.writeFileSync('sw.js', sw);

console.log('HQ 2.0 built | inner ' + h.length + ' chars | ' + log.length + ' edits | sw ' + next);
