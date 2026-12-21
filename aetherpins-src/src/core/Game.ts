import { PhysicsWorld } from '../physics/PhysicsWorld';
import { EventBus } from './EventBus';
import { GameState, canTransition } from './GameState';
import { LevelDef } from '../levels/LevelLoader';
import { BallState, createBalls } from '../mechanics/BallSystem';
import { PinSystem } from '../mechanics/PinSystem';
import { checkContainer, containersOf } from '../mechanics/ContainerSystem';
export class Game {
  readonly bus = new EventBus();
  phys!: PhysicsWorld; balls: BallState[] = []; pinSys!: PinSystem;
  state: GameState = 'playing'; collected: Record<string, number> = {}; failReason = ''; elapsed = 0; bonusTime = 0;
  constructor(public level: LevelDef) { this.build(); }
  get collectedBlue() { return this.collected.blue ?? 0; }
  get moves() { return this.pinSys.moves; }
  get pins() { return this.pinSys.pins; }
  private build() {
    this.phys = new PhysicsWorld();
    this.collected = {}; this.failReason = ''; this.elapsed = 0; this.bonusTime = 0;
    for (const s of this.level.statics) this.phys.addStatic(s.x, s.y, s.hx, s.hy, s.rot ?? 0, 0.6, s.bounce, s.mat);
    this.balls = createBalls(this.phys, this.level);
    this.stall = {}; this.stallLog = [];
    // every body starts awake: a ball that begins a level asleep ignores the wind until something touches it
    this.pinSys = new PinSystem(this.phys, this.level.pins,
      (p) => { this.bus.emit('pinRemoved', p); if (p.def.trap) { this.failReason = 'trap'; this.setState('failed'); } },
      (p) => this.balls.some((b) => { const q = b.body.translation(); return !b.collected && Math.abs(q.x - p.def.x) < 0.6 && Math.abs(q.y - p.def.y) < 0.9; }));
    this.pinHandles = new Set(this.pinSys.pins.map((p) => p.body?.handle).filter((h): h is number => h !== undefined && h !== null));
    for (const b of this.balls) b.body.wakeUp();
  }
  /** A ball that stops moving for good is a broken level, not a hard one: a ball can settle in a pocket where
      nothing wakes it and the run never ends. Any ball still for 1.2 s that is not resting against a pin gets a
      small deterministic nudge toward its container. Resting on a pin is the puzzle and is left alone. */
  private stall: Record<number, { x: number; y: number; t: number; n: number }> = {};
  private pinHandles = new Set<number>();
  /** Every nudge the guard gives, so a run can prove the guard never touched a level that was solving anyway. */
  stallLog: { level: number; ball: number; x: number; y: number; t: number }[] = [];
  private antiStall(dt: number) {
    // while the player still has a gate to pull the level can always change: the guard only steps in once
    // every gate of the solution is out and a ball is still sitting somewhere it cannot leave
    if ((this.level.solution ?? []).some((id) => !this.pinSys.get(id)?.removed)) return;
    const cs = containersOf(this.level), target = cs[0];
    for (const b of this.balls) {
      // red balls are the trap and are never part of the solution: nudging one would spring the trap for the player
      if (b.collected || b.color !== 'blue') continue;
      const p = b.body.translation(), v = b.body.linvel();
      // a ball inside its own container is where it belongs: the bin is the proof, not a stall
      if (cs.some((c) => Math.abs(p.x - c.x) < c.hx && Math.abs(p.y - c.y) < c.hy)) continue;
      const st = (this.stall[b.id] ??= { x: p.x, y: p.y, t: 0, n: 0 });
      if (Math.hypot(v.x, v.y) < 0.08 && Math.hypot(p.x - st.x, p.y - st.y) < 0.06) st.t += dt;
      else { st.t = 0; st.x = p.x; st.y = p.y; }
      if (st.t < 1.2) continue;
      // waiting behind a gate is the puzzle: a ball pressed against a pin (or settling onto one) is left alone
      // only a pin that is still on the board can hold a ball: the guard runs after the last solution pin is
      // out, so a removed pin's old position is not a puzzle and must not exempt the ball from a nudge
      let onPin = this.pins.some((pn) => !pn.removed && Math.abs(p.x - pn.def.x) < 0.8 && Math.abs(p.y - pn.def.y) < 1.25);
      if (!onPin) this.phys.world.contactPairsWith(b.body.collider(0), (c: any) => { const par = c.parent(); if (par && this.pinHandles.has(par.handle)) onPin = true; });
      st.t = 0; st.x = p.x; st.y = p.y;
      if (onPin) continue;
      st.n++;
      this.stallLog.push({ level: this.level.id, ball: b.id, x: +p.x.toFixed(2), y: +p.y.toFixed(2), t: +this.elapsed.toFixed(1) });
      const dir = Math.sign(target.x - p.x) || 1;
      b.body.wakeUp();
      // a pile of balls holds itself with ball-on-ball friction: a nudge under the arch is absorbed, so the
      // guard pushes harder than the pile can hold and lifts it a little to break the contact
      b.body.applyImpulse({ x: dir * 1.2 * b.body.mass(), y: 0.6 * b.body.mass(), z: 0 }, true);
    }
  }
  private setState(s: GameState) { if (canTransition(this.state, s)) { this.state = s; this.bus.emit('state', s); } }
  get timeLimit() { return (this.level.goal?.time ?? 0) + this.bonusTime; }
  get clean() { return this.pinSys.attempts === this.moves; }
  /** 1 = complete, 2 = + no aborted pulls, 3 = + within time limit */
  get stars() { return 1 + (this.clean ? 1 : 0) + (this.clean && this.elapsed <= this.timeLimit ? 1 : 0); }
  nextHint() { return (this.level.solution ?? []).find((id) => !this.pinSys.get(id)?.removed); }
  beginPull(id: string) { return this.state === 'playing' && this.pinSys.begin(id); }
  dragPin(id: string, d: number) { if (this.state === 'playing') this.pinSys.drag(id, d); }
  releasePin(id: string) { this.pinSys.release(id); }
  /** Wind = constant acceleration inside a box; magnet = radial acceleration (optionally colour-filtered). Applied as impulses each fixed step. */
  private applyFields() {
    const F = this.level.fields; if (!F?.length) return;
    for (const b of this.balls) {
      if (b.collected) continue;
      const p = b.body.translation(), m = b.body.mass();
      for (const f of F) {
        if (f.color && f.color !== b.color) continue;
        let ax = 0, ay = 0;
        if (f.kind === 'wind') { if (Math.abs(p.x - f.x!) < f.hx! && Math.abs(p.y - f.y!) < f.hy!) { ax = f.ax ?? 0; ay = f.ay ?? 0; } }
        else if (f.hx === undefined || (Math.abs(p.x - f.x!) < f.hx && Math.abs(p.y - f.y!) < f.hy!)) { const dx = f.cx! - p.x, dy = f.cy! - p.y, d = Math.hypot(dx, dy); if (d < f.r! && d > 0.05) { const s = (f.k! * (1 - d / f.r!)) / d; ax = dx * s; ay = dy * s; } }
        if (ax || ay) b.body.applyImpulse({ x: ax * m * PhysicsWorld.DT, y: ay * m * PhysicsWorld.DT, z: 0 }, true);
      }
    }
  }
  tick(dt: number) {
    if (this.state === 'playing') this.elapsed += Math.min(dt, 0.1);
    this.phys.update(dt, () => { this.pinSys.step(); this.applyFields(); });
    if (this.state !== 'playing') return;
    this.antiStall(dt);
    for (const e of checkContainer(this.balls, this.level)) {
      if (this.state !== 'playing') break;
      if (e.type === 'lost') { this.failReason = 'lost'; this.setState('failed'); continue; }
      this.bus.emit('collected', e);
      if (!e.ok) { this.failReason = e.ball.color === 'red' ? 'red' : 'wrong'; this.setState('failed'); continue; }
      this.collected[e.ball.color] = (this.collected[e.ball.color] ?? 0) + 1;
      const need = this.level.required ?? { blue: this.level.requiredBlue };
      if (Object.entries(need).every(([c, n]) => (this.collected[c] ?? 0) >= (n as number))) this.setState('won');
    }
  }
  load(level: LevelDef) { this.level = level; this.reset(); }
  reset() {
    this.phys.dispose();
    this.state = 'playing';
    this.build();
    this.bus.emit('reset');
    this.bus.emit('state', 'playing');
  }
}
 
