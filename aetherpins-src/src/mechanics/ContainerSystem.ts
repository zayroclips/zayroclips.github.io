import { BallState } from './BallSystem';
import { LevelDef, Cont } from '../levels/LevelLoader';
export const containersOf = (l: LevelDef): Cont[] => l.containers ?? [{ ...l.container, color: 'blue' }];
export type ContainerEvent = { type: 'collected'; ball: BallState; x: number; y: number; ok: boolean } | { type: 'lost'; ball: BallState };
/** Position-based detection: each ball is counted at most once; ok=false when the container's colour differs from the ball's. */
export function checkContainer(balls: BallState[], l: LevelDef): ContainerEvent[] {
  const out: ContainerEvent[] = [], cs = containersOf(l);
  for (const b of balls) {
    if (b.collected) continue;
    const p = b.body.translation(), c = cs.find((q) => Math.abs(p.x - q.x) < q.hx && Math.abs(p.y - q.y) < q.hy);
    if (c) { b.collected = true; out.push({ type: 'collected', ball: b, x: p.x, y: p.y, ok: c.color === b.color }); }
    else if (p.y < -5 || Math.abs(p.x) > 8) { b.collected = true; out.push({ type: 'lost', ball: b }); }
  }
  return out;
}
 
