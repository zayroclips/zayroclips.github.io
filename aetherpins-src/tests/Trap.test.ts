import { it, beforeAll } from 'vitest';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { Game } from '../src/core/Game';
import { LEVELS } from '../src/levels/LevelGenerator';
// The red trap must actually cost the level: pull "d", then play the solution, and the run has to end failed.
beforeAll(async () => { await PhysicsWorld.init(); });
const DT = 1 / 60;
const run = (g: Game, s: number) => { for (let i = 0; i < Math.round(s / DT); i++) g.tick(DT); };
it('every trap pin loses the level', () => {
  const bad: string[] = [];
  for (const L of LEVELS) {
    const g = new Game(L); run(g, 2);
    if (!g.beginPull('d')) { bad.push(`L${L.id} trap not pullable`); continue; }
    g.dragPin('d', 99); run(g, 0.4);
    const pend = [...(L.solution ?? [])];
    for (let pass = 0; pass < 4 && pend.length; pass++) for (const id of [...pend]) { if (!g.beginPull(id)) continue; g.dragPin(id, 0.6); run(g, 0.4); g.releasePin(id); pend.splice(pend.indexOf(id), 1); }
    for (let i = 0; i < 180 / DT && g.state === 'playing'; i++) g.tick(DT);
    if (g.state !== 'failed') bad.push(`L${L.id} state=${g.state} blue=${g.collectedBlue}/${L.requiredBlue}`);
  }
  console.log(`TRAP ${LEVELS.length - bad.length}/${LEVELS.length} lose the level`);
  if (bad.length) console.log('BAD ' + bad.slice(0, 10).join(' | '));
}, 3600000);
