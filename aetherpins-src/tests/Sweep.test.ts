import { it, beforeAll } from 'vitest';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { Game } from '../src/core/Game';
import { LevelDef } from '../src/levels/LevelLoader';
import { LEVELS } from '../src/levels/LevelGenerator';
// Fast triage: one clean play per level (pull the recorded solution in order), FROM/TO slice the range.
beforeAll(async () => { await PhysicsWorld.init(); });
const DT = 1 / 60;
const run = (g: Game, s: number) => { for (let i = 0; i < Math.round(s / DT); i++) g.tick(DT); };
function play(L: LevelDef) {
  const g = new Game(L); run(g, 2);
  const pend = [...(L.solution ?? [])];
  for (let pass = 0; pass < 4 && pend.length; pass++) for (const id of [...pend]) {
    if (!g.beginPull(id)) continue;
    g.dragPin(id, 99); run(g, 0.4); pend.splice(pend.indexOf(id), 1);
  }
  for (let i = 0; i < 180 / DT && g.state === 'playing'; i++) g.tick(DT);
  return { won: g.state === 'won', blue: g.collectedBlue, st: g.state, rs: g.failReason, t: g.elapsed };
}
it('sweeps levels with one clean play each', () => {
  const from = Number(process.env.FROM ?? 1), to = Number(process.env.TO ?? 100);
  const bad: string[] = []; let n = 0;
  for (const L of LEVELS.filter((l) => l.id >= from && l.id <= to)) {
    const r = play(L); n++;
    if (!r.won) bad.push(`L${L.id} ${r.blue}/${L.requiredBlue} ${r.st}/${r.rs} t=${r.t.toFixed(0)}`);
  }
  console.log(`SWEEP ${n - bad.length}/${n} clean`);
  if (bad.length) console.log('BAD ' + bad.join(' | '));
}, 3600000);
