import * as THREE from 'three';
export interface InputHandlers { pick(id: string): boolean; drag(id: string, d: number): void; release(id: string): void; dir(id: string): [number, number] | null }
/** Unified pointer input (mouse, touch, pen) via Pointer Events. */
export class InputManager {
  private ray = new THREE.Raycaster(); private plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private active: { id: string; pointer: number; start: THREE.Vector3 } | null = null;
  constructor(private el: HTMLElement, private camera: THREE.Camera, private hits: () => THREE.Object3D[], private h: InputHandlers) {
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', (e) => this.down(e));
    el.addEventListener('pointermove', (e) => this.move(e));
    for (const t of ['pointerup', 'pointercancel'] as const) el.addEventListener(t, (e) => this.up(e));
    // a capture that never landed (see grab) must not leave a pin dragging: the release is also caught on the window
    for (const t of ['pointerup', 'pointercancel'] as const) addEventListener(t, (e) => this.up(e as PointerEvent), true);
  }
  private world(e: PointerEvent) {
    const r = this.el.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
    return this.ray.ray.intersectPlane(this.plane, new THREE.Vector3());
  }
  private down(e: PointerEvent) {
    if (this.active) return;
    this.world(e); const hit = this.ray.intersectObjects(this.hits(), false)[0]; const id = hit?.object.userData.pinId as string | undefined;
    const p = this.world(e); if (!id || !p || !this.h.pick(id)) return;
    this.active = { id, pointer: e.pointerId, start: p }; this.grab(e.pointerId); this.el.style.cursor = 'grabbing';
  }
  /** Capture keeps the drag alive when the finger slides off the canvas. It throws when the browser has already
      dropped that pointer (a cancelled touch, or a pointerdown that is not tied to a live pointer): the drag
      still works from the moves we do get, and the window listeners in the constructor end it, so no pin is
      ever left stuck mid-drag. */
  private grab(id: number) { try { this.el.setPointerCapture(id); } catch { /* no active pointer to capture */ } }
  private move(e: PointerEvent) {
    const a = this.active;
    if (!a) { this.world(e); this.el.style.cursor = this.ray.intersectObjects(this.hits(), false).length ? 'grab' : 'default'; return; }
    if (e.pointerId !== a.pointer) return;
    const p = this.world(e), d = this.h.dir(a.id); if (!p || !d) return;
    this.h.drag(a.id, (p.x - a.start.x) * d[0] + (p.y - a.start.y) * d[1]);
  }
  private up(e: PointerEvent) { if (this.active?.pointer !== e.pointerId) return; this.h.release(this.active.id); this.active = null; this.el.style.cursor = 'default'; }
  cancel() { if (this.active) { this.h.release(this.active.id); this.active = null; } }
}
 
