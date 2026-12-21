import type RAPIER from '@dimforge/rapier3d-compat';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { PinDef } from '../levels/LevelLoader';
export const PIN_R = 0.09;
const PIN_SPEED = 10, DOOR_SPEED = 3, DT = PhysicsWorld.DT;
export interface PinState { def: PinDef; body: RAPIER.RigidBody | null; disp: number; target: number; travel: number; removed: boolean; dragging: boolean; base: number }
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
/** Pin kinds: normal (pull it), locked (`after`: opens only once another pin is out), fragile (cannot be pulled; breaks by itself
    after N player pulls), door (cannot be pulled; opens/closes on a timer and stays open while a ball is passing). */
export class PinSystem {
  pins: PinState[] = []; moves = 0; attempts = 0; private t = 0;
  constructor(private phys: PhysicsWorld, defs: PinDef[], private onRemoved: (p: PinState) => void, private blocked: (p: PinState) => boolean = () => false) {
    for (const d of defs) {
      const h = d.dx !== 0;
      this.pins.push({ def: d, body: phys.addPin(d.x, d.y, h ? d.halfLen : PIN_R, h ? PIN_R : d.halfLen), disp: 0, target: 0, travel: 2 * d.halfLen + 0.3, removed: false, dragging: false, base: 0 });
    }
  }
  get(id: string) { return this.pins.find((p) => p.def.id === id); }
  isLocked(p: PinState) { return !!p.def.after && !this.get(p.def.after)?.removed; }
  begin(id: string) {
    const p = this.get(id);
    if (!p || p.removed || p.def.fragile || p.def.door || this.isLocked(p) || this.pins.some((q) => q.dragging)) return false;
    p.dragging = true; p.base = p.disp; this.attempts++; return true;
  }
  drag(id: string, d: number) { const p = this.get(id); if (p?.dragging) p.target = Math.min(Math.max(p.base + d, 0), p.travel); }
  release(id: string) { const p = this.get(id); if (!p) return; p.dragging = false; if (!p.removed) p.target = p.disp; } // stays put: a returning kinematic pin could crush a ball
  private place(p: PinState) { p.body!.setNextKinematicTranslation({ x: p.def.x + p.def.dx * p.disp, y: p.def.y + p.def.dy * p.disp, z: 0 }); }
  step() {
    this.t += DT;
    for (const p of this.pins) {
      if (!p.body) continue;
      if (p.def.door) {
        const d = p.def.door, src = d.link ? this.get(d.link) : null;
        // a linked gate opens only while its pin is pulled: the player opens it, the clock does not
        const open = src ? src.disp > src.travel * 0.7 : (this.t % d.period) / d.period < d.open; let want = open ? p.travel * 0.95 : 0;
        if (!open && p.disp > 0 && this.blocked(p)) want = p.disp;
        p.disp += clamp(want - p.disp, DOOR_SPEED * DT); this.place(p); continue;
      }
      // a pin being pulled is a ghost: a kinematic body sliding up through a ball that happens to rest on its
      // tip launches that ball out of the board at ~10 m/s. The gate opens the moment the player pulls, so the
      // collider goes passive while it travels and turns solid again if the player lets go mid-pull.
      p.body.collider(0).setSensor(p.dragging);
      if (p.def.fragile && !p.removed && this.moves >= p.def.fragile) { p.removed = true; p.target = p.travel; this.onRemoved(p); }
      p.disp += clamp(p.target - p.disp, PIN_SPEED * DT);
      // a gate opens at just over half its travel, not at 85%: the player drags a pin roughly its own visible
      // length, and a shorter pin never reached the old threshold, so the gate stayed shut and a chained level
      // could not advance at all. 0.55 keeps every pin pullable by a normal drag.
      if (!p.removed && p.disp >= p.travel * 0.55) { p.removed = true; p.dragging = false; p.target = p.travel; this.moves++; this.onRemoved(p); }
      if (p.removed && p.disp >= p.travel - 1e-3) { this.phys.world.removeRigidBody(p.body); p.body = null; continue; }
      this.place(p);
    }
  }
}
 
