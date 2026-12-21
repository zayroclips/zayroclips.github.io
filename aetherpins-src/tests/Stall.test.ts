import { it, beforeAll } from 'vitest';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { Game } from '../src/core/Game';
import { LevelDef } from '../src/levels/LevelLoader';
import { LEVELS } from '../src/levels/LevelGenerator';
// LEVEL=82 RUNS=50 npx vitest run tests/Stall.test.ts — one level, the same pulls, N times: count the runs that stall.
beforeAll(async () => { await PhysicsWorld.init(); });
const DT = 1 / 60;
const run = (g: Game, s: number) => { for (let i = 0; i < Math.round(s / DT); i++) g.tick(DT); };
function play(L: LevelDef) {
  const g = new Game(L); run(g, 2);
  const pend = [...(L.solution ?? [])];
  for (let pass = 0; pass < 4 && pend.length; pass++) for (const id of [...pend]) {
    if (!g.beginPull(id)) continue;
    g.dragPin(id, 0.6); run(g, 0.4); g.releasePin(id); pend.splice(pend.indexOf(id), 1);
  }
  for (let i = 0; i < 180 / DT && g.state === 'playing'; i++) g.tick(DT);
  return g;
}
it('repeats one level and counts stalls', () => {
  const id = Number(process.env.LEVEL ?? 82), N = Number(process.env.RUNS ?? 50);
  const L = LEVELS.find((l) => l.id === id)!;
  let won = 0; const stuck: string[] = [];
  for (let n = 0; n < N; n++) {
    const g = play(L);
    if (g.state === 'won') won++;
    else stuck.push(`run${n} ${g.collectedBlue}/${L.requiredBlue} ${g.state}/${g.failReason} left=${g.balls.filter((b) => !b.collected).map((b) => { const p = b.body.translation(); return `(${p.x.toFixed(2)},${p.y.toFixed(2)})`; }).join('')}`);
  }
  console.log(`STALL level=${id} runs=${N} won=${won} stalls=${N - won}`);
  if (stuck.length) console.log('STUCK ' + stuck.slice(0, 5).join(' | '));
}, 3600000);
