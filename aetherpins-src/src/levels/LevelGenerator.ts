import { LevelDef, PinDef, StaticDef, BallColor, Field, Cont } from './LevelLoader';
import { MatId, tierMats } from '../physics/Materials';
/** Deterministic composition of cascade pieces + one "mechanic" per 10-level block. Every level is verified by the simulation tests. */
const rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const WORLDS = [[0, 33], [33, 66], [66, 100]];
export const MECH = (i: number): string[] => i < 10 ? ['gate', 'door'] : i < 20 ? ['ordered'] : i < 30 ? ['wind'] : i < 40 ? ['fragile'] : i < 50 ? ['magnet'] : i < 60 ? ['door'] : i < 70 ? ['sort'] : i < 80 ? ['wind', 'fragile'] : i < 90 ? ['magnet', 'door', 'ordered'] : ['bounce'];

/** How a level grows with its index: tiers, gates per tier, balls per gate. Gradual on purpose — the first
    level is a three-step board, the last one a five-tier cascade with ten gates and twenty balls. */
export const shape = (i: number) => {
  const tiers = i < 10 ? 3 : 4;
  const gates = i < 30 ? 1 : 2; // gates standing on every tier
  const perGate = i < 10 ? 2 : i < 30 ? 3 : 2;
  return { tiers, gates, perGate };
};

function make(i: number): LevelDef {
  const m = MECH(i), has = (k: string) => m.includes(k);
  const w = i < 33 ? 0 : i < 66 ? 1 : 2, [wa, wb] = WORLDS[w], tt = (i - wa) / (wb - wa), r = rng(i * 7919 + 13);
  // a flat last tier only works when a field pushes the balls across it: the sort block has no field any more,
  // so its last tier keeps its tilt or the balls stop where they land
  const sort = has('sort'), flat = has('wind') || has('magnet') || has('bounce'), door = has('door');
  const { tiers: R, gates: GPT, perGate } = shape(i);
  // one material per tier, never twice in a level: the ball drops from wood onto stone onto metal
  const mats: MatId[] = tierMats(w, R, i);
  const d0 = r() < 0.5 ? -1 : 1, tilt = 0.11 + r() * 0.02;
  const dir = (k: number) => (k % 2 ? -d0 : d0);
  const cy = (k: number) => 4.2 - (k * 5.6) / (R - 1);
  // the last tier of a wind/magnet/bounce board is flat: the field moves the balls, not gravity
  const tl = (k: number) => (flat && k === R - 1 ? (has('ordered') && has('magnet') ? 0.14 : has('magnet') ? 0.05 : 0) : tilt);
  // per-block silhouette recipes: ramp length and offset are per level, not per block
  const REC: { hx: number[]; off: number[] }[] = [
    { hx: [2.9], off: [0.25] },
    { hx: [2.9, 2.3], off: [0.25, 0.85] },
    { hx: [2.3, 2.9], off: [0.85, 0.25] },
    { hx: [2.6, 2.6, 2.6], off: [0.55, 0.55, 0.55] },
    { hx: [2.95, 2.25], off: [0.2, 0.9] },
    { hx: [2.4, 2.9, 2.2], off: [0.75, 0.25, 0.95] },
    { hx: [2.8, 2.2], off: [0.35, 0.95] },
    { hx: [2.2, 2.9, 2.4], off: [0.95, 0.25, 0.75] },
    { hx: [2.9, 2.4], off: [0.25, 0.75] },
    { hx: [2.5, 2.9, 2.3], off: [0.65, 0.25, 0.85] },
    { hx: [2.45, 2.3, 2.85], off: [0.35, 0.9, 0.3] },
    { hx: [2.75, 2.5, 2.35], off: [0.4, 0.65, 0.85] },
  ];
  const rec = REC[Math.floor(i / 10) % REC.length];
  const jit = rng(i * 104729 + 7);
  /** A tier runs from its downhill lip (where the ball falls off) up to the side wall. The uphill end is flush
      with the wall on purpose: a gap there is a wedge that traps a ball forever. */
  const span = (k: number) => {
    const hx0 = Math.min(3.2 - rec.off[k % rec.off.length], rec.hx[k % rec.hx.length] + (jit() - 0.5) * 0.1);
    const cx0 = -dir(k) * rec.off[k % rec.off.length];
    // the downhill lip must stay at least 1.2 clear of the side wall: a lip closer than that leaves a pocket
    // exactly one ball wide where the ball wedges between the ramp's end face and the wall and never falls
    const raw = cx0 + dir(k) * hx0, downEnd = Math.sign(raw) * Math.min(Math.abs(raw), 2.0), upEnd = -dir(k) * 3.25;
    return { cx: (downEnd + upEnd) / 2, hx: Math.abs(downEnd - upEnd) / 2, downEnd };
  };
  const surf = (k: number, x: number) => cy(k) + (x - span(k).cx) * Math.tan(-dir(k) * tl(k)) + 0.06 / Math.cos(tl(k));
  const sx = dir(R - 1);
  const statics: StaticDef[] = [
    { x: -3.35, y: 0, hx: 0.1, hy: 5.2, mat: 'stone' }, { x: 3.35, y: 0, hx: 0.1, hy: 5.2, mat: 'stone' },
  ];
  for (let k = 0; k < R; k++) statics.push({ x: span(k).cx, y: cy(k), hx: span(k).hx, hy: 0.06, rot: -dir(k) * tl(k), mat: mats[k] });

  // ---- pins: gates on every tier. f is measured from the downhill lip (0) to the wall (1).
  const pins: PinDef[] = [];
  const gateIds: string[] = [];
  // absolute distances from the downhill lip: fractions drift into the side wall on the short tiers and a ball
  // spawned inside the wall gets launched out of the board
  // keep every gate and every ball clear of the side wall: a ball squeezed between a pin and the wall is
  // where the timing-dependent losses came from (a ball spawned or shoved there gets launched out of the board)
  const clampTo = (x: number, m: number) => Math.sign(x) * Math.min(Math.abs(x), m);
  // gates stand 0.55 per ball apart: two gates closer than their own groups' length spawn balls inside each
  // other, and the solver launches the overlapping pair straight out of the board
  const gateStep = 0.6 * perGate + 0.5;
  const gateX = (k: number, g: number) => clampTo(span(k).downEnd - dir(k) * (1.0 + gateStep * g), 2.35);
  const ballX = (k: number, g: number, j: number) => clampTo(gateX(k, g) - dir(k) * (0.45 + 0.6 * j), 2.85);
  for (let k = 0; k < R; k++) for (let g = 0; g < GPT; g++) {
    const x = gateX(k, g);
    pins.push({ id: `g${k}_${g}`, x, y: surf(k, x) + 0.43, halfLen: 0.3, dx: 0, dy: 1 });
    gateIds.push(`g${k}_${g}`);
  }
  // ordered boards unlock one TIER at a time, not one pin: every gate on tier k opens together once the last gate
  // of tier k-1 is out. A single serial chain of eight gates leaves exactly one live pin at any moment and the
  // other seven grey, with nothing on screen telling the player which one woke up; measured on 81/82 a
  // player-order pass opened 1 of 8 and then nothing moved for the rest of the level.
  if (has('ordered')) for (let k = 1; k < R; k++) for (let g = 0; g < GPT; g++) pins.find((p) => p.id === `g${k}_${g}`)!.after = `g${k - 1}_${GPT - 1}`;
  if (has('fragile')) pins.find((p) => p.id === gateIds[gateIds.length - 1])!.fragile = gateIds.length - 1;
  if (door) {
    const k = R - 1, x = clampTo(span(k).downEnd - dir(k) * 0.5, 2.6);
    pins.push({ id: 'door', x, y: surf(k, x) + 0.43, halfLen: 0.3, dx: 0, dy: 1, door: { period: 3.6, open: has('ordered') && has('magnet') ? 1.6 : 0.45, ...(i < 10 ? { link: gateIds[0] } : {}) } });
  }

  // ---- trap shelf: two red balls sit on a shelf above the top tier, behind a gate the player must not pull.
  // The shelf keeps them out of the blue cascade entirely; pulling "d" tips them into the flow and they end up
  // in the blue container, which loses the level. One shelf per level, on the top tier, where nothing falls on it.
  // the shelf sits over the middle of tier 2, clear of the wall side where the cascade lands, high enough
  // for the balls underneath to pass: reds stay put unless the player pulls their gate
  const TK = 1, tUpX = -dir(TK) * 0.6, tShelfY = surf(TK, tUpX) + 1.05;
  {
    statics.push({ x: tUpX, y: tShelfY, hx: 0.85, hy: 0.05, rot: -dir(TK) * 0.1, mat: 'wood' });
    pins.push({ id: 'd', x: tUpX + dir(TK) * 0.75, y: tShelfY + 0.4, halfLen: 0.3, dx: 0, dy: 1, trap: true });
  }

  // ---- balls: every gate holds its own group on the uphill side of its pin
  const balls: LevelDef['balls'] = [];
  for (let k = 0; k < R; k++) for (let g = 0; g < GPT; g++) for (let j = 0; j < perGate; j++) {
    const x = ballX(k, g, j);
    balls.push({ x, y: surf(k, x) + 0.28, color: 'blue' as BallColor });
  }
  // the two reds on the trap shelf
  for (let j = 0; j < 2; j++) balls.push({ x: tUpX + dir(TK) * (0.05 - 0.62 * j), y: tShelfY + 0.31, color: 'red' as BallColor });
  const nb = balls.filter((b) => b.color === 'blue').length;

  // one wide bin under the last lip. A second container needs its own clear approach, and a gold group has no
  // slot left on the tier once the gates are placed: both spawned balls inside the gates.
  // the bin is wide and deep enough for the whole cascade: sixteen balls stack about two units deep, and a ball
  // resting on the top of that pile has to be inside the count, not perched above it
  statics.push({ x: sx * 0.2, y: -3.4, hx: 0.08, hy: 1.3, mat: 'stone' }, { x: sx * 2.0, y: -4.6, hx: 1.9, hy: 0.08, mat: 'metal' });
  const containers: Cont[] = [{ x: sx * 1.9, y: -3.7, hx: 1.85, hy: 1.9, color: 'blue', mat: 'metal' }];
  // the pad's high end runs into the side wall: a gap behind it is a pocket where a ball comes to rest for good
  if (has('bounce')) { const px = -sx * 2.75; statics.push({ x: px, y: surf(R - 1, px) + 0.55, hx: 1.0, hy: 0.06, rot: -sx * 0.5, bounce: 1, mat: 'metal' }); }

  // ---- fields, unchanged in strength and zone: a force acts only on the flat last-tier strip
  const fields: Field[] = [], zone = { x: 0, y: surf(R - 1, 0) + 0.55, hx: 3.3, hy: 0.65 };
  if (has('wind')) fields.push({ kind: 'wind', x: 0, y: surf(R - 1, 0) + 0.55, hx: 3.3, hy: 0.65, ax: sx * 2.4, ay: 0 });
  if (has('magnet')) fields.push({ kind: 'magnet', cx: sx * 1.7, cy: -3.3, k: 11, r: 13, color: 'blue', ...zone });
  // the sort block used to add two opposite magnets and a second container; with one bin they only fought over
  // the same balls and held them out of the bin

  const solution = gateIds.filter((id) => !pins.find((p) => p.id === id)!.fragile);
  const gold = 0; // a gold group has no clear slot on a single tier: it spawned inside the gates
  if (gold) for (let j = 0; j < gold; j++) { const x = ballX(R - 1, 0, j + 2); balls.push({ x, y: surf(R - 1, x) + 0.28, color: 'gold' as BallColor }); }
  return {
    id: i + 1, name: '', world: w, ballRadius: 0.25, balls, statics, pins, container: containers[0], containers, fields,
    requiredBlue: nb, required: gold ? { blue: nb, gold } : undefined,
    goal: { blue: nb, red: 2, gold, gates: solution.length, time: 180 + (R - 3) * 15 + (door ? 15 : 0) + (flat ? 10 : 0) },
    solution, par: solution.length, mech: m,
  };
}
export const LEVELS: LevelDef[] = Array.from({ length: 100 }, (_, i) => make(i));
