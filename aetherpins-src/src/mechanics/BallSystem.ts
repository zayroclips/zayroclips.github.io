import type RAPIER from '@dimforge/rapier3d-compat';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { LevelDef, BallColor } from '../levels/LevelLoader';
export interface BallState { id: number; color: BallColor; body: RAPIER.RigidBody; collected: boolean }
export const createBalls = (phys: PhysicsWorld, l: LevelDef): BallState[] =>
  l.balls.map((b, id) => ({ id, color: b.color, collected: false, body: phys.addBall(b.x, b.y, l.ballRadius) }));
 
