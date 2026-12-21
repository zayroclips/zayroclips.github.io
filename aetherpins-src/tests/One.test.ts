import { it, beforeAll } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { Game } from '../src/core/Game';
import { LevelDef } from '../src/levels/LevelLoader';
import { LEVELS } from '../src/levels/LevelGenerator';
import { MATS, MatId, worstContrast, MIN_CONTRAST } from '../src/physics/Materials';
// Dev loop: LEVEL=1 npx vitest run tests/One.test.ts — one level, the full 41-play matrix, plus shape/time/contrast.
beforeAll(async () => { await PhysicsWorld.init(); });
interface V { name: string; rev: boolean; delay: number; slow: boolean; pre: number; dt?: number; ids?: string[]; abort?: boolean }
const mk = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const fuzz = (L: LevelDef, seed: number): V[] => { const r = mk(seed * 31 + 7); return Array.from({ length: 30 }, (_, i) => ({ name: `fuzz${i}`, rev: false, delay: 0.2 + r() * 5.8, slow: r() < 0.3, pre: r() * 12, dt: [1 / 30, 1 / 60, 1 / 144][Math.floor(r() * 3)], abort: r() < 0.4, ids: [...L.solution!].sort(() => r() - 0.5) })); };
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
  for (let i = 0; i < 120 / DT && g.state === 'playing'; i++) g.tick(DT);
  return { won: g.state === 'won', blue: g.collectedBlue, st: g.state, rs: g.failReason, t: g.elapsed };
}
it('plays one level with the full matrix and reports shape, time and contrast', () => {
  const id = Number(process.env.LEVEL ?? 1);
  const L = LEVELS.find((l) => l.id === id)!;
  const res = [...VARIANTS, ...fuzz(L, L.id)].map((v) => ({ v, ...play(L, v) }));
  const bad = res.filter((r) => !r.won);
  const mats = [...new Set(L.statics.map((s) => s.mat).filter(Boolean))] as MatId[];
  const times = res.filter((r) => r.won).map((r) => r.t);
  const info = {
    level: L.id, tiers: new Set(L.statics.filter((s) => s.mat && s.hx > 1.2 && s.hy === 0.06).map((s) => s.y)).size,
    pins: L.pins.length, traps: L.pins.filter((p) => p.trap).length, balls: L.balls.length,
    blue: L.requiredBlue, red: L.balls.filter((b) => b.color === 'red').length, par: L.par, limit: L.goal?.time,
    mats, contrast: Object.fromEntries(mats.map((m) => [m, +worstContrast(m).toFixed(2)])),
    minContrast: mats.length ? +Math.min(...mats.map((m) => worstContrast(m))).toFixed(2) : 0,
    won: res.length - bad.length, total: res.length,
    winTimeMax: times.length ? +Math.max(...times).toFixed(1) : null,
    winTimeMin: times.length ? +Math.min(...times).toFixed(1) : null,
    fails: bad.slice(0, 6).map((x) => `${x.v.name} ${x.blue}/${L.requiredBlue} ${x.st}/${x.rs} t=${x.t.toFixed(0)}`),
  };
  mkdirSync('reports', { recursive: true });
  writeFileSync(`reports/one-${L.id}.json`, JSON.stringify(info, null, 1));
  console.log('ONE_RESULT ' + JSON.stringify(info));
}, 900000);
