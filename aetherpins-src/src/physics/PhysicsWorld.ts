import RAPIER from '@dimforge/rapier3d-compat';
import { MATS, type MatId } from './Materials';
export const G = { STATIC: 1, BALL: 2, PIN: 4 };
/**
 * Feel tuning for the whole game.
 * `timeScale` runs the fixed-step simulation faster than wall-clock time: the balls (and the pins) move
 * quicker without touching a single trajectory, so every level keeps solving exactly as it was verified.
 * `gravity`/`linDamp`/`angDamp` are the physical dials and are deliberately left at the values the levels
 * were generated and tested against.
 */
export const TUNE = { gravity: -9.81, linDamp: 0.05, angDamp: 0.3, timeScale: 1.7 };
const grp = (m: number, f: number) => ((m << 16) | f) >>> 0;
let ready = false;
export class PhysicsWorld {
  static readonly DT = 1 / 120;
  /** Most fixed steps a single frame may run: a 20 fps device at 1.4x still fits (8 steps). */
  static readonly MAX_STEPS = 16;
  world: RAPIER.World;
  private acc = 0;
  static async init() { if (!ready) { await RAPIER.init(); ready = true; } }
  constructor() {
    this.world = new RAPIER.World({ x: 0, y: TUNE.gravity, z: 0 });
    this.world.timestep = PhysicsWorld.DT;
  }
  /** `mat` gives the ramp its surface behaviour: ice runs fast and grippy stone slows the ball down. */
  addStatic(x: number, y: number, hx: number, hy: number, rot = 0, hz = 0.6, bounce?: number, mat?: MatId) {
    const m = mat ? MATS[mat] : null;
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, 0).setRotation({ x: 0, y: 0, z: Math.sin(rot / 2), w: Math.cos(rot / 2) }));
    const cd = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setFriction(m ? m.friction : 0.6).setRestitution(bounce ?? (m ? m.restitution : 0.1)).setCollisionGroups(grp(G.STATIC, G.BALL));
    if (bounce) cd.setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max); // a bouncy pad returns (nearly) all the ball's energy
    this.world.createCollider(cd, body);
    return body;
  }
  addBall(x: number, y: number, r: number) {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, 0)
      .enabledTranslations(true, true, false).enabledRotations(false, false, true)
      .setCcdEnabled(true).setCanSleep(false).setLinearDamping(TUNE.linDamp).setAngularDamping(TUNE.angDamp));
    // a ball rolls on a ramp whatever its friction is (rolling, not sliding), so friction here is not grip on
    // the tiers: it is only how hard balls stick to each other. At 0.5 four balls that arrive together lock into
    // an arch on a 7-degree tier and never move again (measured L49 fuzz8, L81 spaced-1s); at 0.08 the pile
    // slides apart and each ball rolls on.
    this.world.createCollider(RAPIER.ColliderDesc.ball(r).setDensity(1).setFriction(0.08).setRestitution(0.2)
      .setCollisionGroups(grp(G.BALL, G.STATIC | G.BALL | G.PIN)), body);
    return body;
  }
  addPin(x: number, y: number, hx: number, hy: number) {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y, 0));
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, 0.6).setFriction(0.3).setCollisionGroups(grp(G.PIN, G.BALL)), body);
    return body;
  }
  /** Fixed-timestep update, independent of display refresh rate. */
  update(dt: number, onStep?: () => void) {
    this.acc += Math.min(dt, 0.1) * TUNE.timeScale;
    let n = 0;
    while (this.acc >= PhysicsWorld.DT && n < PhysicsWorld.MAX_STEPS) { onStep?.(); this.world.step(); this.acc -= PhysicsWorld.DT; n++; }
    if (this.acc >= PhysicsWorld.DT) this.acc = 0;
    return n;
  }
  dispose() { this.world.free(); }
}
