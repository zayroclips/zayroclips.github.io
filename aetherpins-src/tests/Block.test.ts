import { it, beforeAll } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { Game } from '../src/core/Game';
import { LevelDef } from '../src/levels/LevelLoader';
import { LEVELS } from '../src/levels/LevelGenerator';
// Run one 10-level block with the same variant matrix as the full sim: `BLOCK=0 npx vitest run tests/Block.test.ts`
beforeAll(async () => { await PhysicsWorld.init(); });
interface V { name: string; rev: boolean; delay: number; slow: boolean; pre: number; dt?: number; ids?: string[]; abort?: boolean }
const mk = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const FUZZ = 30;
const fuzz = (L: LevelDef, seed: number): V[] => { const r = mk(seed * 31 + 7); return Array.from({ length: FUZZ }, (_, i) => ({ name: `fuzz${i}`, rev: false, delay: 0.2 + r() * 5.8, slow: r() < 0.3, pre: r() * 12, dt: [1 / 30, 1 / 60, 1 / 144][Math.floor(r() * 3)], abort: r() < 0.4, ids: [...L.solution!].sort(() => r() - 0.5) })); };
const F = (name: string, o: Partial<V>): V => ({ name, rev: false, delay: 0.4, slow: false, pre: 2, ...o });
const VARIANTS: V[] = [F('fast', {}), F('fast-reverse', { rev: true }), F('spaced-1s', { delay: 1 }), F('spaced-2s', { delay: 2 }), F('spaced-3s', { delay: 3 }), F('spaced-5s', { delay: 5 }), F('spaced-3s-reverse', { delay: 3, rev: true }), F('slow-drag', { delay: 1, slow: true }), F('late-start-10s', { pre: 10 }), F('30fps', { dt: 1 / 30 }), F('144fps', { dt: 1 / 144 })];
let DT = 1 / 60;
const run = (g: Game, s: number) => { for (let i = 0; i < Math.round(s / DT); i++) g.tick(DT); };
function pullAll(g: Game, ids: string[], v: { delay: number; slow?: boolean; abort?: boolean }) {
  const pending = [...ids];
  for (let pass = 0; pass < 4 && pending.length; pass++) for (const id of [...pending]) {
    if (!g.beginPull(id)) continue;
    const tr = g.pinSys.get(id)!.travel;
    if (v.abort) { g.dragPin(id, tr * 0.4); run(g, 0.35); g.releasePin(id); run(g, 0.5); g.beginPull(id); }
    if (v.slow) { for (let i = 1; i <= 120; i++) { g.dragPin(id, (tr * i) / 120); g.tick(DT); } }
    g.dragPin(id, 0.6); run(g, v.delay); pending.splice(pending.indexOf(id), 1);
  }
}
function play(L: LevelDef, v: V) {
  DT = v.dt ?? 1 / 60; const g = new Game(L); run(g, v.pre); const ids = v.ids ?? [...L.solution!]; if (v.rev) ids.reverse();
  pullAll(g, ids, v);
  for (let i = 0; i < 90 / DT && g.state === 'playing'; i++) g.tick(DT);
  const left = g.balls.filter((b) => !b.collected && b.color !== 'red').map((b) => { const p = b.body.translation(); return `(${p.x.toFixed(2)},${p.y.toFixed(2)})`; }).join('');
  return { won: g.state === 'won', blue: g.collectedBlue, st: g.state, rs: g.failReason, left };
}
it('plays one 10-level block with fixed + randomized pull timings', () => {
  const b = Number(process.env.BLOCK ?? 0);
  // BLOCK=n runs that block; FROM/TO slice it further when a block is too heavy for one run
  const from = Number(process.env.FROM ?? b * 10 + 1), to = Number(process.env.TO ?? b * 10 + 10);
  const levels = LEVELS.filter((l) => l.id >= from && l.id <= to);
  const rows: any[] = []; let plays = 0;
  for (const L of levels) {
    const res = [...VARIANTS, ...fuzz(L, L.id)].map((v) => ({ v, ...play(L, v) }));
    const bad = res.filter((r) => !r.won); plays += res.length;
    const fails = bad.map((x) => `${x.v.name} ${x.blue}/${L.requiredBlue} d=${x.v.delay.toFixed(1)} pre=${x.v.pre.toFixed(1)} fps=${Math.round(1 / (x.v.dt ?? 1 / 60))} order=${(x.v.ids ?? []).join('>')} abort=${x.v.abort} state=${x.st}/${x.rs} stuck@${x.left}`);
    rows.push({ name: `Level ${L.id}`, won: res.length - bad.length, total: res.length, fails });
  }
  mkdirSync('reports', { recursive: true }); writeFileSync(`reports/block-${b}.json`, JSON.stringify({ rows, plays }));
  const bad = rows.filter((r) => r.fails.length);
  console.log(`BLOCK_RESULT block=${b} plays=${plays} clean=${rows.length - bad.length}/${rows.length}`);
  for (const r of bad) console.log('BAD', r.name, `${r.won}/${r.total}`, r.fails[0]);
}, 1800000);
