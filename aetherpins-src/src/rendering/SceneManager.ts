import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Game } from '../core/Game';
import { PIN_R, PinState } from '../mechanics/PinSystem';
import { containersOf } from '../mechanics/ContainerSystem';
import type { PinDef } from '../levels/LevelLoader';
import { addLights } from './Lighting';
import { CameraManager } from './CameraManager';
import { ballMat, pinMat, pinCapMat, pinBackMat, wallMat, kindMat, BALL_COLORS, PinKind } from './Materials';
 
const PAL = [{ bg: 0x123a44, back: 0x1f5560, wall: 0x45b09a }, { bg: 0x2a1448, back: 0x3b2370, wall: 0xb455e0 }, { bg: 0x2b1d12, back: 0x4a3320, wall: 0xe0a24a }];

/** Visual identity of each 10-level block: sky, two parallax layers, sun glow, light colour, dust motes. */
export const BLOCK = [
  { sky: 0xf3b9c8, far: 0x6d5a86, mid: 0x9a86b3, glow: 0xffe0b8, light: 0xffd7a8, mote: 0xfff3cf }, // 1  Crystal Meadow · dawn
  { sky: 0x14302c, far: 0x1d4a3c, mid: 0x2c6b52, glow: 0x9ff0b8, light: 0xbdf5c8, mote: 0xc8ffd4 }, // 2  deep grove
  { sky: 0x1b1030, far: 0x2b1a4d, mid: 0x43286e, glow: 0xff5fa8, light: 0xff8fc8, mote: 0x9fe8ff }, // 3  reactor hall
  { sky: 0x0f2230, far: 0x17415a, mid: 0x20637f, glow: 0x8fe6ff, light: 0xbfefff, mote: 0xffffff }, // 4  coolant tunnels
  { sky: 0x2a1030, far: 0x4a1a4a, mid: 0x7a2a63, glow: 0xffa63d, light: 0xffc07a, mote: 0xffd0a0 }, // 5  city skyline
  { sky: 0x3a2418, far: 0x5a3a22, mid: 0x7d5533, glow: 0xffd9a0, light: 0xffe0b0, mote: 0xfff0c8 }, // 6  temple court
  { sky: 0x140d1c, far: 0x241634, mid: 0x3a2350, glow: 0xffb86b, light: 0xffc98f, mote: 0xffe0a8 }, // 7  inner sanctum
  { sky: 0x9fd6f0, far: 0x6fa8d0, mid: 0xa8d8ee, glow: 0xffffff, light: 0xffffff, mote: 0xffffff }, // 8  sky rift
  { sky: 0x1a0d0a, far: 0x3a1a10, mid: 0x6a2a12, glow: 0xff7a2a, light: 0xff9a4a, mote: 0xffb066 }, // 9  obsidian forge
  { sky: 0x0b1030, far: 0x123a52, mid: 0x1d5a6a, glow: 0x7dffc8, light: 0xbfffe0, mote: 0xd8fff0 }, // 10 aurora peak
];
export const blockOf = (id: number) => BLOCK[Math.max(0, Math.min(9, Math.floor((id - 1) / 10)))];

interface Burst { pts: THREE.Points; vel: Float32Array; life: number }
export class SceneManager {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new CameraManager();
  pinHits: THREE.Mesh[] = [];
  private dyn = new THREE.Group(); private stat = new THREE.Group();
  private ballMeshes: THREE.Mesh[] = []; private pinMeshes: THREE.Group[] = []; private gripRings: THREE.Mesh[] = [];
  private halos: THREE.Mesh[] = []; hintPin: string | null = null;
  private bursts: Burst[] = []; private t = 0;
  private ballGeo: THREE.SphereGeometry; private ballMats = { blue: ballMat(BALL_COLORS.blue), red: ballMat(BALL_COLORS.red), gold: ballMat(BALL_COLORS.gold) };
  private pinMats = { normal: pinMat('normal'), locked: pinMat('locked'), fragile: pinMat('fragile'), door: pinMat('door') };
  private capMat = pinCapMat(); private backMat = pinBackMat(); private bounceMat = kindMat(0xff8a3d); private anim: ((t: number) => void)[] = []; private doorLamps: { id: string; lamp: THREE.Mesh; frame: THREE.Group }[] = []; private layers: THREE.Mesh[] = []; private motes: THREE.Points | null = null; private pr = 2; private light: THREE.DirectionalLight;
  constructor(private canvas: HTMLCanvasElement, private game: Game) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.3;
    this.scene.background = new THREE.Color(0x141c3d);
    this.scene.add(this.stat, this.dyn); this.light = addLights(this.scene, this.renderer);
    this.ballGeo = new THREE.SphereGeometry(game.level.ballRadius, 32, 24);
    this.buildStatic(); this.buildDynamic(); this.resize();
    game.bus.on('reset', () => { this.buildStatic(); this.buildDynamic(); });
    game.bus.on('collected', (e: { x: number; y: number; ball: { color: 'blue' | 'red' | 'gold' } }) => this.burst(e.x, e.y, BALL_COLORS[e.ball.color]));
    addEventListener('resize', () => this.resize());
  }
  setQuality(hq: boolean) {
    this.pr = hq ? 2 : 1; this.light.castShadow = hq;
    const size = hq ? 2048 : 1024;
    if (this.light.shadow.mapSize.x !== size) { this.light.shadow.mapSize.set(size, size); this.light.shadow.map?.dispose(); this.light.shadow.map = null; }
    this.resize();
  }
  private kindOf(d: PinDef): PinKind { return d.door ? 'door' : d.fragile ? 'fragile' : d.after ? 'locked' : 'normal'; }
  private matFor(d: PinDef) { return this.pinMats[this.kindOf(d)]; }
  /** Materials that outlive a level rebuild; everything else created for a level is disposed with it. */
  private sharedMats() { return [this.ballMats.blue, this.ballMats.red, this.ballMats.gold, this.pinMats.normal, this.pinMats.locked, this.pinMats.fragile, this.pinMats.door, this.capMat, this.backMat, this.bounceMat]; }
  private buildStatic() {
    this.stat.children.forEach((c) => (c as THREE.Mesh).geometry?.dispose()); this.stat.clear();
    const pal = PAL[this.game.level.world ?? 0];
    const bk = blockOf(this.game.level.id);
    this.scene.background = new THREE.Color(bk.sky);
    // full-bleed gradient sky per block, with a soft horizon glow and vignette
    this.layers = [];
    const tint = (hex: number, mix: number) => new THREE.Color(pal.back).lerp(new THREE.Color(hex), mix);
    const gradTex = (top: THREE.Color, bottom: THREE.Color) => {
      const c = document.createElement('canvas'); c.width = 4; c.height = 256;
      const g = c.getContext('2d')!;
      const grd = g.createLinearGradient(0, 0, 0, 256);
      grd.addColorStop(0, '#' + top.getHexString()); grd.addColorStop(0.62, '#' + bottom.getHexString());
      grd.addColorStop(1, '#' + bottom.clone().lerp(new THREE.Color(0x000000), 0.35).getHexString());
      g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    };
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(26, 18), new THREE.MeshBasicMaterial({ map: gradTex(tint(bk.sky, 0.55), tint(bk.mid, 0.45)) }));
    sky.position.set(0, 0.2, -0.95); this.stat.add(sky); this.layers.push(sky);
    // soft radial glow (sun / forge light) as a real gradient sprite, not a flat disc
    const softTex = (hex: number) => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d')!;
      const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      const col = new THREE.Color(hex);
      grd.addColorStop(0, 'rgba(' + [col.r, col.g, col.b].map((v) => Math.round(v * 255)).join(',') + ',0.85)');
      grd.addColorStop(0.45, 'rgba(' + [col.r, col.g, col.b].map((v) => Math.round(v * 255)).join(',') + ',0.28)');
      grd.addColorStop(1, 'rgba(' + [col.r, col.g, col.b].map((v) => Math.round(v * 255)).join(',') + ',0)');
      g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    };
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: softTex(bk.glow), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.position.set(-2.6, 5.6, -0.9); this.stat.add(glow); this.layers.push(glow);
    // horizon haze low in the frame
    const haze = new THREE.Mesh(new THREE.PlaneGeometry(26, 5.5), new THREE.MeshBasicMaterial({ map: softTex(tint(bk.far, 0.5).getHex()), transparent: true, opacity: 0.5, depthWrite: false }));
    haze.position.set(0, -6.4, -0.9); this.stat.add(haze); this.layers.push(haze);
    // drifting dust motes for depth
    const N = 46, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 12; pos[i * 3 + 1] = (Math.random() - 0.5) * 11; pos[i * 3 + 2] = -1.2 - Math.random() * 2.2; }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (this.motes) { this.scene.remove(this.motes); this.motes.geometry.dispose(); }
    this.motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: bk.mote, size: 0.055, transparent: true, opacity: 0.75, depthWrite: false }));
    this.scene.add(this.motes);
    this.light.color.setHex(bk.light);
    this.anim = [];
    for (const c of containersOf(this.game.level)) {
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(c.hx * 2, c.hy * 2), new THREE.MeshBasicMaterial({ color: c.color === 'gold' ? 0xffc83d : 0x37e6a0, transparent: true, opacity: 0.3 }));
      glow.position.set(c.x, c.y, -0.6); this.stat.add(glow);
    }
    for (const f of this.game.level.fields ?? []) {
      if (f.kind === 'wind') {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(f.hx! * 2, f.hy! * 2), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.12, depthWrite: false })); q.position.set(f.x!, f.y!, -0.5); this.stat.add(q);
        // a real fan on the upwind edge of the zone: hub, rim and three spinning blades
        const fx = f.x! - Math.sign(f.ax!) * (f.hx! - 0.55);
        const lid = this.game.level.id;
        const fr = 0.5 + 0.09 * (lid % 3);            // fan size changes level by level (visual only)
        const fdy = ((lid % 4) - 1.5) * 0.08;         // and so does where it sits on the board
        const hub = new THREE.Mesh(new THREE.CircleGeometry(fr, 28), new THREE.MeshStandardMaterial({ color: 0x2b3b52, roughness: 0.6, metalness: 0.3 }));
        hub.position.set(fx, f.y! + fdy, -0.35); this.stat.add(hub);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(fr, 0.05, 8, 30), new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x2b6a80, emissiveIntensity: 0.8 }));
        rim.position.set(fx, f.y! + fdy, -0.3); this.stat.add(rim);
        const blades = new THREE.Group(); blades.position.set(fx, f.y! + fdy, -0.28); this.stat.add(blades);
        for (let i = 0; i < 3; i++) {
          const bl = new THREE.Mesh(new THREE.PlaneGeometry(fr * 0.8, 0.14), new THREE.MeshStandardMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.92, side: THREE.DoubleSide }));
          bl.position.set(fr * 0.42, 0, 0); bl.rotation.z = (i * Math.PI * 2) / 3; const pivot = new THREE.Group(); pivot.rotation.z = (i * Math.PI * 2) / 3; pivot.add(bl); blades.add(pivot);
        }
        this.anim.push((t) => { blades.rotation.z = -Math.sign(f.ax!) * t * 7.5; });
        const arrows = Array.from({ length: 6 }, () => { const a = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 3), new THREE.MeshBasicMaterial({ color: 0xcff6ff })); a.rotation.z = (f.ax! > 0 ? -1 : 1) * Math.PI / 2; this.stat.add(a); return a; });
        this.anim.push((t) => arrows.forEach((a, i) => a.position.set(f.x! + Math.sign(f.ax!) * (((t * 1.5 + i * (f.hx! / 3)) % (f.hx! * 2)) - f.hx!), f.y! + ((i % 3) - 1) * 0.25, -0.3)));
      } else {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 14), new THREE.MeshStandardMaterial({ color: f.color === 'gold' ? 0xffc83d : 0xc77dff, emissive: f.color === 'gold' ? 0xb07a00 : 0x9b3dff, emissiveIntensity: 1.2 })); orb.position.set(f.cx!, f.cy!, 0.2); this.stat.add(orb);
        this.anim.push((t) => orb.scale.setScalar(1 + 0.12 * Math.sin(t * 5)));
      }
    }
    // a gate reads as closed before the player touches it: stone posts, a lintel and a state lamp
    this.doorLamps = [];
    for (const p of this.game.level.pins) if (p.door) {
      const g = new THREE.Group(); const postMat = new THREE.MeshStandardMaterial({ color: 0x3a3550, roughness: 0.85 });
      const ph = p.halfLen * 2 + 0.55, py = p.y;
      for (const sx2 of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, ph, 1.0), postMat); post.position.set(p.x + sx2 * 0.62, py, -0.1); post.castShadow = true; g.add(post); }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.16, 1.0), postMat); lintel.position.set(p.x, py + ph / 2, -0.1); lintel.castShadow = true; g.add(lintel);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshStandardMaterial({ color: 0xff5a5a, emissive: 0xff2222, emissiveIntensity: 1.4 }));
      lamp.position.set(p.x, py + ph / 2 + 0.2, 0.2); g.add(lamp);
      this.stat.add(g); this.doorLamps.push({ id: p.id, lamp, frame: g });
    }
    const mat = wallMat(pal.wall);
    for (const s of this.game.level.statics) {
      const m = new THREE.Mesh(new RoundedBoxGeometry(s.hx * 2, s.hy * 2, 1.2, 3, Math.min(s.hx, s.hy, 0.08)), mat);
      m.position.set(s.x, s.y, 0); if (s.bounce) m.material = this.bounceMat; m.rotation.z = s.rot ?? 0; m.castShadow = m.receiveShadow = true; this.stat.add(m);
    }
  }
  private clearDyn() {
    const shared = this.sharedMats();
    this.dyn.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      if (o.geometry !== this.ballGeo) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) if (!shared.includes(m)) m.dispose();
    });
    this.dyn.clear(); this.pinHits = []; this.ballMeshes = []; this.pinMeshes = []; this.gripRings = []; this.halos = []; this.hintPin = null;
  }
  /** One pin: a matte backing plate, a machined body and a silhouette that says which kind it is.
      Kinds differ by shape (caps, collar + padlock, a split seam, a handle + light strip), never by colour alone. */
  private buildPin(p: PinState): THREE.Group {
    const d = p.def, h = d.dx !== 0;
    const w = h ? d.halfLen * 2 : PIN_R * 2, ht = h ? PIN_R * 2 : d.halfLen * 2;
    const kind = this.kindOf(d), mat = this.pinMats[kind];
    const g = new THREE.Group();
    const box = (bw: number, bh: number, bd: number, r: number) => new RoundedBoxGeometry(bw, bh, bd, 2, Math.max(0.01, Math.min(r, Math.min(bw, bh) / 2 - 0.002)));
    const long = h ? w : ht, short = h ? ht : w;
    const back = new THREE.Mesh(box(w + 0.13, ht + 0.13, 0.2, 0.05), this.backMat); back.position.z = -0.13; g.add(back);
    if (kind === 'fragile') {
      const half = long / 2 - 0.035; // a real seam: this pin is going to break by itself
      for (const s of [-1, 1]) {
        const b = new THREE.Mesh(box(h ? half : short, h ? short : half, 0.5, PIN_R * 0.7), mat);
        b.position.set(h ? s * (half / 2 + 0.03) : 0, h ? 0 : s * (half / 2 + 0.03), 0);
        b.rotation.z = s * 0.04; b.castShadow = true; g.add(b);
      }
    } else {
      const body = new THREE.Mesh(box(w, ht, 0.5, PIN_R * 0.9), mat); body.castShadow = body.receiveShadow = true; g.add(body); g.userData.body = body;
    }
    if (kind !== 'fragile') {
      const capL = Math.min(0.1, long * 0.16), cw = short * 1.1; // bright machined ends: the same grip on every kind
      for (const s of [-1, 1]) {
        const cap = new THREE.Mesh(box(h ? capL : cw, h ? cw : capL, 0.54, 0.03), this.capMat);
        cap.position.set(h ? s * (long / 2 - capL / 2 - 0.004) : 0, h ? 0 : s * (long / 2 - capL / 2 - 0.004), 0);
        g.add(cap);
      }
    }
    if (kind === 'locked') {
      const collar = new THREE.Mesh(box(h ? 0.16 : short * 1.26, h ? short * 1.26 : 0.16, 0.58, 0.05), this.capMat); g.add(collar);
      const lock = new THREE.Group();
      const body = new THREE.Mesh(box(0.17, 0.14, 0.12, 0.03), mat); lock.add(body);
      const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.019, 6, 14, Math.PI), this.capMat); shackle.position.y = 0.07; lock.add(shackle);
      lock.position.z = 0.33; g.add(lock); g.userData.lock = lock; // hidden once the lock opens
    }
    if (kind === 'door') {
      const bar = new THREE.Mesh(box(h ? 0.36 : short * 0.92, h ? short * 0.92 : 0.36, 0.12, 0.04), this.capMat); bar.position.z = 0.32; g.add(bar);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(h ? w * 0.9 : 0.06, h ? 0.06 : ht * 0.9, 0.52), new THREE.MeshBasicMaterial({ color: 0x9ff6ff, transparent: true, opacity: 0.6, depthWrite: false })); strip.position.z = 0.27; g.add(strip);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.max(0.16, short * 1.5), 0.022, 8, 26), new THREE.MeshBasicMaterial({ color: 0xffe6a8, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    ring.visible = false; g.add(ring); this.gripRings.push(ring); // "you are holding this"
    const hit = new THREE.Mesh(new THREE.BoxGeometry(h ? w : 0.7, h ? 0.7 : ht, 1.2), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData.pinId = d.id; g.add(hit); // generous touch target
    const halo = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, ht + 0.35, 0.9), new THREE.MeshBasicMaterial({ color: 0x37e6a0, transparent: true, opacity: 0.4, depthWrite: false })); halo.visible = false; g.add(halo); this.halos.push(halo);
    return g;
  }
  private buildDynamic() {
    this.clearDyn();
    for (const b of this.game.balls) { const m = new THREE.Mesh(this.ballGeo, this.ballMats[b.color]); m.castShadow = true; this.ballMeshes.push(m); this.dyn.add(m); }
    for (const p of this.game.pins) {
      const g = this.buildPin(p);
      this.pinMeshes.push(g); this.pinHits.push(g.children.find((c) => c.userData.pinId) as THREE.Mesh); this.dyn.add(g);
    }
  }
  private burst(x: number, y: number, color: number) {
    const n = 24, pos = new Float32Array(n * 3), vel = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos.set([x, y, 0.3], i * 3); const a = Math.random() * 6.28, s = 1 + Math.random() * 2.5; vel.set([Math.cos(a) * s, Math.sin(a) * s + 1, 0], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size: 0.12, transparent: true, depthWrite: false }));
    this.scene.add(pts); this.bursts.push({ pts, vel, life: 0.8 });
  }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.pr)); this.renderer.setSize(w, h, false); this.cam.fit(w / h);
  }
  render(dt: number) {
    this.t += dt;
    // parallax drift + dust motes
    if (this.layers.length >= 3) { this.layers[0].position.x = Math.sin(this.t * 0.06) * 0.35; this.layers[1].position.x = Math.sin(this.t * 0.11 + 1) * 0.22; }
    if (this.motes) { const a = this.motes.geometry.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { a.setY(i, a.getY(i) + dt * 0.06); if (a.getY(i) > 5.6) a.setY(i, -5.6); } a.needsUpdate = true; }
    this.game.balls.forEach((b, i) => { const p = b.body.translation(), r = b.body.rotation(); this.ballMeshes[i].position.set(p.x, p.y, 0); this.ballMeshes[i].quaternion.set(r.x, r.y, r.z, r.w); });
    const h2 = (p: PinState) => p.def.dx !== 0;
    this.game.pins.forEach((p, i) => {
      const g = this.pinMeshes[i], horiz = h2(p), drag = p.dragging && !p.removed;
      g.position.set(p.def.x + p.def.dx * p.disp, p.def.y + p.def.dy * p.disp, drag ? 0.16 : 0);
      g.visible = !(p.removed && !p.body);
      // drag feel: the pin lifts toward the camera, stretches along its own axis and squeezes across it
      const ease = Math.min(1, dt * 14), wantLong = drag ? 1.04 : 1, wantShort = drag ? 0.965 : 1;
      const sc = g.userData.s as [number, number] | undefined;
      const sLong = sc ? sc[0] + (wantLong - sc[0]) * ease : wantLong, sShort = sc ? sc[1] + (wantShort - sc[1]) * ease : wantShort;
      g.userData.s = [sLong, sShort];
      const shrink = p.removed ? Math.max(0.01, 1 - (p.disp / p.travel - 0.85) / 0.15) : 1;
      g.scale.set((horiz ? sLong : sShort) * shrink, (horiz ? sShort : sLong) * shrink, 1);
      if (p.def.after && !p.def.door && !p.def.fragile) {
        // an `after` pin starts locked and becomes a normal pin once its key is out: the metal has to change with
        // the lock, not just the little padlock, or a player reads an open pin as still locked
        const locked = this.game.pinSys.isLocked(p);
        const lk = g.userData.lock as THREE.Object3D | undefined; if (lk) lk.visible = locked;
        const body = g.userData.body as THREE.Mesh | undefined;
        if (body && body.material !== (locked ? this.pinMats.locked : this.pinMats.normal)) body.material = locked ? this.pinMats.locked : this.pinMats.normal;
      }
      const ring = this.gripRings[i]; ring.visible = drag;
      if (drag) { const pulse = 0.5 + 0.5 * Math.sin(this.t * 15); ring.scale.setScalar(1 + 0.07 * pulse); (ring.material as THREE.MeshBasicMaterial).opacity = 0.3 + 0.35 * pulse; }
      const hl = this.halos[i]; hl.visible = (this.hintPin === p.def.id || drag) && !p.removed;
      (hl.material as THREE.MeshBasicMaterial).color.setHex(drag ? 0xffe6a8 : 0x37e6a0);
      (hl.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.2 * Math.sin(this.t * (drag ? 15 : 6));
    });
    this.pinMats.normal.emissiveIntensity = 0.2 + 0.05 * Math.sin(this.t * 1.6); // a slow sheen, not a blinking lamp
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i]; b.life -= dt;
      const a = b.pts.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let k = 0; k < a.count; k++) { b.vel[k * 3 + 1] -= 6 * dt; a.setXYZ(k, a.getX(k) + b.vel[k * 3] * dt, a.getY(k) + b.vel[k * 3 + 1] * dt, 0.3); }
      a.needsUpdate = true; (b.pts.material as THREE.PointsMaterial).opacity = Math.max(0, b.life / 0.8);
      if (b.life <= 0) { this.scene.remove(b.pts); b.pts.geometry.dispose(); (b.pts.material as THREE.Material).dispose(); this.bursts.splice(i, 1); }
    }
    for (const d of this.doorLamps) { const ps = this.game.pinSys.get(d.id); const open = !!ps && ps.disp > ps.travel * 0.3;
      const lm = d.lamp.material as THREE.MeshStandardMaterial; lm.color.setHex(open ? 0x5cff9d : 0xff5a5a); lm.emissive.setHex(open ? 0x1fbf62 : 0xff2222);
      lm.emissiveIntensity = 1.1 + 0.5 * Math.sin(this.t * (open ? 8 : 4)); }
    this.anim.forEach((f) => f(this.t)); this.cam.update(this.t); this.renderer.render(this.scene, this.cam.camera);
  }
}
 
