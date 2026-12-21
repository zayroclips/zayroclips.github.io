import { it, beforeAll } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { Game } from '../src/core/Game';
import { LEVEL_1, LevelDef } from '../src/levels/LevelLoader';
import { LEVELS } from '../src/levels/LevelGenerator';
// Run via `npm run sim` (sharded across CPU cores). Plays every level the way a real player might.
beforeAll(async () => { await PhysicsWorld.init(); });
interface V { name: string; rev: boolean; delay: number; slow: boolean; pre: number; dt?: number; ids?: string[]; abort?: boolean }
const mk = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const FUZZ = 30;
const fuzz = (L: LevelDef, seed: number): V[] => { const r = mk(seed * 31 + 7); return Array.from({ length: FUZZ }, (_, i) => ({ name: `fuzz${i}`, rev: false, delay: 0.2 + r() * 5.8, slow: r() < 0.3, pre: r() * 12, dt: [1 / 30, 1 / 60, 1 / 144][Math.floor(r() * 3)], abort: r() < 0.4, ids: [...L.solution!].sort(() => r() - 0.5) })); };
const F = (name: string, o: Partial<V>): V => ({ name, rev: false, delay: 0.4, slow: false, pre: 2, ...o });
const VARIANTS: V[] = [F('fast', {}), F('fast-reverse', { rev: true }), F('spaced-1s', { delay: 1 }), F('spaced-2s', { delay: 2 }), F('spaced-3s', { delay: 3 }), F('spaced-5s', { delay: 5 }), F('spaced-3s-reverse', { delay: 3, rev: true }), F('slow-drag', { delay: 1, slow: true }), F('late-start-10s', { pre: 10 }), F('30fps', { dt: 1 / 30 }), F('144fps', { dt: 1 / 144 })];
let DT = 1 / 60;
const run = (g: Game, s: number) => { for (let i = 0; i < Math.round(s / DT); i++) g.tick(DT); };
/** Pull every pending pin (locked pins are retried on later passes), like a player who tries pins in any order. */
function pullAll(g: Game, ids: string[], v: { delay: number; slow?: boolean; abort?: boolean }) {
  const pending = [...ids];
  for (let pass = 0; pass < 4 && pending.length; pass++) for (const id of [...pending]) {
    if (!g.beginPull(id)) continue; // locked / unknown: try again next pass
    const tr = g.pinSys.get(id)!.travel;
    if (v.abort) { g.dragPin(id, tr * 0.4); run(g, 0.35); g.releasePin(id); run(g, 0.5); g.beginPull(id); }
    if (v.slow) { for (let i = 1; i <= 120; i++) { g.dragPin(id, (tr * i) / 120); g.tick(DT); } }
    g.dragPin(id, 99); run(g, v.delay); pending.splice(pending.indexOf(id), 1);
  }
}
function play(L: LevelDef, v: V) {
  DT = v.dt ?? 1 / 60; const g = new Game(L); run(g, v.pre); const ids = v.ids ?? [...L.solution!]; if (v.rev) ids.reverse();
  pullAll(g, ids, v);
  for (let i = 0; i < 90 / DT && g.state === 'playing'; i++) g.tick(DT);
  const left = g.balls.filter((b) => !b.collected && b.color !== 'red').map((b) => { const p = b.body.translation(); return `(${p.x.toFixed(2)},${p.y.toFixed(2)})`; }).join('');
  return { won: g.state === 'won', blue: g.collectedBlue, st: g.state, rs: g.failReason, moves: g.moves, left };
}
/** Quick play used for the minimal-pulls and mechanic-necessity proofs. */
function quick(L: LevelDef, omit?: string, secs = 60) {
  DT = 1 / 60; const g = new Game(L); run(g, 2); pullAll(g, (L.solution ?? []).filter((id) => id !== omit), { delay: 0.4 });
  for (let i = 0; i < secs * 60 && g.state === 'playing'; i++) g.tick(DT);
  return g.state === 'won';
}
it('plays this shard of levels with fixed + randomized pull timings', () => {
  const all: [string, LevelDef][] = [['First Pull (legacy L1)', { ...LEVEL_1, solution: ['a', 'b'] }], ...LEVELS.map((l): [string, LevelDef] => [`Level ${l.id}`, l])];
  const [si, sn] = (process.env.SHARD ?? '0/1').split('/').map(Number); const rows: any[] = []; let plays = 0;
  all.forEach(([name, L], idx) => {
    if (idx % sn !== si) return;
    const res = [...VARIANTS, ...fuzz(L, idx)].map((v) => ({ v, ...play(L, v) })), bad = res.filter((r) => !r.won); plays += res.length;
    const fails = bad.map((b) => `${b.v.name} ${b.blue}/${L.requiredBlue} d=${b.v.delay.toFixed(1)} pre=${b.v.pre.toFixed(1)} fps=${Math.round(1 / (b.v.dt ?? 1 / 60))} order=${(b.v.ids ?? []).join('>')} abort=${b.v.abort} state=${b.st}/${b.rs} stuck@${b.left}`);
    const par = L.solution?.length ?? 0;
    const minimal = (L.solution ?? []).every((id) => !quick(L, id, 40)); // every proper subset of pulls fails => par is the minimum
    const needsField = !!L.fields?.length || L.statics.some((s) => s.bounce); const abl = needsField ? (quick({ ...L, fields: [], statics: L.statics.filter((s) => !s.bounce) }) ? 'NOT necessary' : 'necessary') : 'n/a';
    if (!minimal) fails.push('par not minimal: a smaller set of pulls also wins'); if (abl === 'NOT necessary') fails.push('wind/magnet not needed: level also wins without it');
    rows.push({ name, req: L.requiredBlue, gold: L.required?.gold ?? 0, mech: L.mech ?? [], trap: (L.goal?.red ?? 0) > 0, par, minimal, abl, minBlue: Math.min(...res.map((r) => r.blue)), total: res.length, won: res.length - bad.length, fails });
  });
  mkdirSync('reports', { recursive: true }); writeFileSync(`reports/shard-${si}.json`, JSON.stringify({ rows, plays }));
}, 1800000);
 
