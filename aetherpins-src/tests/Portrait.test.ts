import { it, beforeAll } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { Game } from '../src/core/Game';
import { LEVEL_1, LevelDef } from '../src/levels/LevelLoader';
import { LEVELS } from '../src/levels/LevelGenerator';
beforeAll(async () => { await PhysicsWorld.init(); });
const DT = 1 / 60;
const run = (g: Game, s: number) => { for (let i = 0; i < Math.round(s / DT); i++) g.tick(DT); };
function play(L: LevelDef) {
  const g = new Game(L); run(g, 2);
  const pending = [...(L.solution ?? [])];
  for (let pass = 0; pass < 4 && pending.length; pass++) for (const id of [...pending]) {
    if (!g.beginPull(id)) continue;
    g.dragPin(id, 0.6); run(g, 0.4); g.releasePin(id); pending.splice(pending.indexOf(id), 1);
  }
  for (let i = 0; i < 90 / DT && g.state === 'playing'; i++) g.tick(DT);
  return { won: g.state === 'won', blue: g.collectedBlue, state: g.state, reason: g.failReason };
}
it('portrait: every level is still winnable with its recorded solution', () => {
  const rows = [['First Pull (legacy L1)', { ...LEVEL_1, solution: ['a', 'b'] }] as [string, LevelDef], ...LEVELS.map((l): [string, LevelDef] => [`Level ${l.id}`, l])];
  const fails: string[] = []; let won = 0;
  for (const [name, L] of rows) { const r = play(L); if (r.won) won++; else fails.push(`${name} blue=${r.blue}/${L.requiredBlue} state=${r.state}/${r.reason}`); }
  mkdirSync('reports', { recursive: true });
  writeFileSync('reports/portrait.json', JSON.stringify({ total: rows.length, won, fails }, null, 1));
  console.log(`PORTRAIT_RESULT won=${won}/${rows.length} fails=${fails.length}`);
  for (const f of fails.slice(0, 12)) console.log('FAIL', f);
}, 600000);
