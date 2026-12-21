import { it, beforeAll } from 'vitest';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { Game } from '../src/core/Game';
import { LEVELS } from '../src/levels/LevelGenerator';
// The guard must fire on a ball left standing off its path, and must never touch a ball that is in its bin.
beforeAll(async () => { await PhysicsWorld.init(); });
const DT = 1 / 60;
const run = (g: Game, s: number) => { for (let i = 0; i < Math.round(s / DT); i++) g.tick(DT); };
it('fires on a stranded ball and leaves a binned one alone', () => {
  const L = LEVELS[0];
  // --- positive: pull every gate, then park a blue ball on the top tier, away from the bin
  const g = new Game(L); run(g, 2);
  for (const id of L.solution ?? []) { if (!g.beginPull(id)) continue; g.dragPin(id, 99); run(g, 0.4); }
  run(g, 3);
  const gatesLeft = (L.solution ?? []).filter((id) => !g.pins.find((p) => p.def.id === id)!.removed).length;
  const b = g.balls.find((x) => x.color === 'blue' && !x.collected)!;
  // a quiet flat shelf in the corner opposite the bin: the ball can sit there for ever on its own
  const sx = Math.sign(L.containers![0].x), shelfX = -sx * 2.6;
  g.level.statics.push({ x: shelfX, y: -2.6, hx: 0.9, hy: 0.06 });
  g.phys.addStatic(shelfX, -2.6, 0.9, 0.06, 0, 0.6, undefined);
  const start = { x: shelfX, y: -2.28 };
  b.body.setTranslation({ x: start.x, y: start.y, z: 0 }, true);
  b.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  const before = g.stallLog.length;
  run(g, 3);
  const moved = Math.hypot(b.body.translation().x - start.x, b.body.translation().y - start.y);
  console.log(`GUARD_POS gatesLeft=${gatesLeft} fired=${g.stallLog.length - before} moved=${moved.toFixed(2)} log=${JSON.stringify(g.stallLog.slice(0, 2))}`);
  // --- negative: park another blue ball inside the container box
  const g2 = new Game(L); run(g2, 2);
  for (const id of L.solution ?? []) { if (!g2.beginPull(id)) continue; g2.dragPin(id, 99); run(g2, 0.4); }
  run(g2, 2);
  const c = g2.balls.find((x) => x.color === 'blue' && !x.collected)!;
  const cont = L.containers![0];
  c.body.setTranslation({ x: cont.x, y: cont.y, z: 0 }, true);
  c.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  const b2 = g2.stallLog.length;
  run(g2, 3);
  console.log(`GUARD_NEG fired=${g2.stallLog.length - b2} collected=${c.collected}`);
}, 600000);
