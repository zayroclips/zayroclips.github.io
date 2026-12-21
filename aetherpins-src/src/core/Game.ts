import { PhysicsWorld } from '../physics/PhysicsWorld';
import { EventBus } from './EventBus';
import { GameState, canTransition } from './GameState';
import { LevelDef } from '../levels/LevelLoader';
import { BallState, createBalls } from '../mechanics/BallSystem';
import { PinSystem } from '../mechanics/PinSystem';
import { checkContainer } from '../mechanics/ContainerSystem';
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
    this.pinSys = new PinSystem(this.phys, this.level.pins,
      (p) => { this.bus.emit('pinRemoved', p); if (p.def.trap) { this.failReason = 'trap'; this.setState('failed'); } },
      (p) => this.balls.some((b) => { const q = b.body.translation(); return !b.collected && Math.abs(q.x - p.def.x) < 0.6 && Math.abs(q.y - p.def.y) < 0.9; }));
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
 
