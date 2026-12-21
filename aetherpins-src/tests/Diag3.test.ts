import { it, beforeAll } from 'vitest';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { Game } from '../src/core/Game';
import { LEVELS } from '../src/levels/LevelGenerator';
beforeAll(async () => { await PhysicsWorld.init(); });
const DT = 1 / 60;
const run = (g: Game, s: number) => { for (let i = 0; i < Math.round(s / DT); i++) g.tick(DT); };
it('diagnoses the stuck ball on a magnet level', () => {
  const L = LEVELS.find((l) => l.id === 42)!;
  const g = new Game(L); run(g, 2);
  for (const id of L.solution ?? []) { if (!g.beginPull(id)) continue; g.dragPin(id, 99); run(g, 0.4); }
  run(g, 12);
  const f = L.fields?.[0];
  for (const b of g.balls) {
    const p = b.body.translation(), v = b.body.linvel();
    const inZone = !!f && Math.abs(p.x - f.x!) < f.hx! && Math.abs(p.y - f.y!) < f.hy!;
    console.log(`${b.color} pos=(${p.x.toFixed(2)},${p.y.toFixed(2)}) vel=(${v.x.toFixed(2)},${v.y.toFixed(2)}) asleep=${b.body.isSleeping()} inZone=${inZone} collected=${b.collected}`);
  }
  if (f) console.log('magnet', JSON.stringify(f));
}, 120000);
