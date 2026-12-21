import { LevelDef, PinDef, StaticDef, BallColor, Field, Cont } from './LevelLoader';
/** Deterministic composition of cascade pieces + one "mechanic" per 10-level block. Every level is verified by the simulation tests. */
const rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const WORLDS = [[0, 33], [33, 66], [66, 100]];
export const MECH = (i: number): string[] => i < 10 ? ['gate', 'door'] : i < 20 ? ['ordered'] : i < 30 ? ['wind'] : i < 40 ? ['fragile'] : i < 50 ? ['magnet'] : i < 60 ? ['door'] : i < 70 ? ['sort'] : i < 80 ? ['wind', 'fragile'] : i < 90 ? ['magnet', 'door', 'ordered'] : ['bounce'];
function make(i: number): LevelDef {
  const m = MECH(i), has = (k: string) => m.includes(k), w = i < 33 ? 0 : i < 66 ? 1 : 2, [a, b] = WORLDS[w], tt = (i - a) / (b - a), r = rng(i * 7919 + 13);
  const sort = has('sort'), flat = has('wind') || has('magnet') || has('bounce') || sort, door = has('door');
  let R = Math.min(3, [1, 2, 3][w] + (tt > 0.5 ? 1 : 0) + (r() < 0.3 ? 1 : 0));
  if (flat || door || has('ordered') || has('fragile')) R = Math.max(R, 2);
  if (sort || has('bounce')) R = 2; if ((has('wind') && has('fragile')) || (has('magnet') && door)) R = 3;
  // per-block silhouette: blocks 2,4,7,9 are taller stacks, 1,3,5,6,8,10 stay low and wide
  if ([1, 3, 8].includes(Math.floor(i / 10))) R = Math.min(4, R + 1);
  // block 1 climbs from one ramp to three: the silhouette itself gets taller as the block goes on
  if (i < 10) R = [1, 2, 2, 2, 2, 3, 3, 3, 3, 3][i];
  if (i >= 10 && i < 20) R = [2, 2, 3, 2, 3, 2, 3, 2, 3, 3][i - 10];
  if (i >= 20 && i < 30) R = [2, 2, 2, 3, 2, 3, 3, 2, 3, 3][i - 20];
  if (i >= 30 && i < 40) R = [2, 2, 3, 2, 3, 2, 3, 2, 3, 3][i - 30];
  if (i >= 40 && i < 50) R = [2, 2, 2, 3, 2, 3, 2, 3, 3, 3][i - 40];
  if (i >= 50 && i < 60) R = [2, 2, 3, 2, 3, 2, 3, 3, 2, 3][i - 50];
  if (i >= 60 && i < 70) R = [2, 2, 2, 2, 2, 2, 2, 2, 2, 2][i - 60];
  if (i >= 70 && i < 80) R = [3, 3, 3, 3, 3, 3, 3, 3, 3, 3][i - 70];
  if (i >= 80 && i < 90) R = [3, 3, 3, 3, 3, 3, 3, 3, 3, 3][i - 80];
  let G = Math.min(R, 1 + w + (r() < 0.5 ? 1 : 0));
  if (has('ordered') || has('fragile')) G = Math.max(G, 2);
  if (flat || door) G = Math.min(G, R - 1); if (sort || has('bounce')) G = 1; G = Math.max(1, Math.min(G, R));
  let ks: number[];
  if (has('gate')) { const gs = new Set([0]); while (gs.size < G) gs.add(Math.floor(r() * R)); ks = [...gs].sort((p, q) => p - q); } else ks = Array.from({ length: G }, (_, k) => k);
  let nb = Math.min(6, 2 + w + Math.floor(tt * 2) + Math.floor(r() * 2)), ng = 0; if (flat && !sort) nb = Math.min(nb, 5); if (sort) { nb = i < 70 ? 2 : 3; ng = nb; }
  const tr1 = r(), tr2 = r(), red = ((has('gate') && i >= 5) || has('ordered')) && tr1 < [0.3, 0.6, 0.85][w] ? 1 + Math.floor(tr2 * 3) : 0;
  const d0 = r() < 0.5 ? -1 : 1, tilt = 0.12 + r() * 0.03;
  const dir = (k: number) => (k % 2 ? -d0 : d0), cy = (k: number) => (R === 1 ? 0.4 : 4.1 - (k * 5.6) / (R - 1)), tl = (k: number) => (flat && k === R - 1 ? (has('ordered') && has('magnet') ? 0.14 : has('magnet') ? 0.05 : 0) : tilt);
  // every level of block 1 has its own layout recipe: ramp lengths and offsets are per level, not per block
  const B1: { hx: number[]; off: number[] }[] = [
    { hx: [2.9], off: [0.25] },                                  // L1  one ramp, the plainest board in the game
    { hx: [2.9, 2.3], off: [0.25, 0.85] },                       // L2  long ramp over a short one
    { hx: [2.3, 2.9], off: [0.85, 0.25] },                       // L3  short over long, mirrored
    { hx: [2.6, 2.6, 2.6], off: [0.55, 0.55, 0.55] },            // L4  three even steps
    { hx: [2.95, 2.25], off: [0.2, 0.9] },                       // L5  wide top, narrow bottom
    { hx: [2.4, 2.9, 2.2], off: [0.75, 0.25, 0.95] },            // L6  three uneven steps
    { hx: [2.8, 2.2], off: [0.35, 0.95] },                       // L7  long over short, tight drop
    { hx: [2.2, 2.9, 2.4], off: [0.95, 0.25, 0.75] },            // L8  short top, long middle
    { hx: [2.9, 2.4], off: [0.25, 0.75] },                       // L9  long over medium
    { hx: [2.5, 2.9, 2.3], off: [0.65, 0.25, 0.85] },            // L10 the block's challenge
  ];
  // block 2 (the fan block): its own recipes, and the wind band moves and changes strength level by level
  const B2: { hx: number[]; off: number[] }[] = [
    { hx: [2.9, 2.4], off: [0.25, 0.75] },
    { hx: [2.4, 2.9], off: [0.75, 0.25] },
    { hx: [2.6, 2.6, 2.3], off: [0.55, 0.55, 0.85] },
    { hx: [2.95, 2.2], off: [0.2, 0.95] },
    { hx: [2.3, 2.9, 2.5], off: [0.85, 0.25, 0.65] },
    { hx: [2.8, 2.3], off: [0.35, 0.85] },
    { hx: [2.5, 2.9, 2.2], off: [0.65, 0.25, 0.95] },
    { hx: [2.9, 2.5], off: [0.25, 0.65] },
    { hx: [2.2, 2.6, 2.9], off: [0.95, 0.55, 0.25] },
    { hx: [2.6, 2.9, 2.4], off: [0.55, 0.25, 0.75] },
  ];
  // block 3 (the fan block, levels 21-30)
  const B3: { hx: number[]; off: number[] }[] = [
    { hx: [2.9, 2.4], off: [0.25, 0.75] },
    { hx: [2.4, 2.9], off: [0.75, 0.25] },
    { hx: [2.6, 2.6, 2.3], off: [0.55, 0.55, 0.85] },
    { hx: [2.95, 2.2], off: [0.2, 0.95] },
    { hx: [2.3, 2.9, 2.5], off: [0.85, 0.25, 0.65] },
    { hx: [2.8, 2.3], off: [0.35, 0.85] },
    { hx: [2.5, 2.9, 2.2], off: [0.65, 0.25, 0.95] },
    { hx: [2.9, 2.5], off: [0.25, 0.65] },
    { hx: [2.2, 2.6, 2.9], off: [0.95, 0.55, 0.25] },
    { hx: [2.5, 2.9, 2.3], off: [0.65, 0.25, 0.85] },
  ];
  // block 4 (fragile pins, levels 31-40)
  const B4: { hx: number[]; off: number[] }[] = [
    { hx: [2.9, 2.5], off: [0.25, 0.65] },
    { hx: [2.5, 2.9], off: [0.65, 0.25] },
    { hx: [2.6, 2.6, 2.4], off: [0.55, 0.55, 0.75] },
    { hx: [2.95, 2.3], off: [0.2, 0.85] },
    { hx: [2.3, 2.9, 2.6], off: [0.85, 0.25, 0.55] },
    { hx: [2.8, 2.4], off: [0.35, 0.75] },
    { hx: [2.4, 2.9, 2.3], off: [0.75, 0.25, 0.85] },
    { hx: [2.9, 2.6], off: [0.25, 0.55] },
    { hx: [2.3, 2.6, 2.9], off: [0.85, 0.55, 0.25] },
    { hx: [2.6, 2.9, 2.4], off: [0.55, 0.25, 0.75] },
  ];
  // block 5 (magnet, levels 41-50)
  const B5: { hx: number[]; off: number[] }[] = [
    { hx: [2.9, 2.4], off: [0.25, 0.75] },
    { hx: [2.4, 2.9], off: [0.75, 0.25] },
    { hx: [2.6, 2.6, 2.3], off: [0.55, 0.55, 0.85] },
    { hx: [2.95, 2.2], off: [0.2, 0.95] },
    { hx: [2.3, 2.9, 2.5], off: [0.85, 0.25, 0.65] },
    { hx: [2.8, 2.3], off: [0.35, 0.85] },
    { hx: [2.5, 2.9, 2.2], off: [0.65, 0.25, 0.95] },
    { hx: [2.9, 2.5], off: [0.25, 0.65] },
    { hx: [2.2, 2.6, 2.9], off: [0.95, 0.55, 0.25] },
    { hx: [2.6, 2.9, 2.4], off: [0.55, 0.25, 0.75] },
  ];
  // block 6 (timed doors, levels 51-60)
  const B6: { hx: number[]; off: number[] }[] = [
    { hx: [2.9, 2.4], off: [0.25, 0.75] },
    { hx: [2.4, 2.9], off: [0.75, 0.25] },
    { hx: [2.6, 2.6, 2.3], off: [0.55, 0.55, 0.85] },
    { hx: [2.95, 2.2], off: [0.2, 0.95] },
    { hx: [2.3, 2.9, 2.5], off: [0.85, 0.25, 0.65] },
    { hx: [2.8, 2.3], off: [0.35, 0.85] },
    { hx: [2.5, 2.9, 2.2], off: [0.65, 0.25, 0.95] },
    { hx: [2.9, 2.5], off: [0.25, 0.65] },
    { hx: [2.2, 2.6, 2.9], off: [0.95, 0.55, 0.25] },
    { hx: [2.6, 2.9, 2.4], off: [0.55, 0.25, 0.75] },
  ];
  // block 7 (two containers / colour sort, levels 61-70)
  const B7: { hx: number[]; off: number[] }[] = [
    { hx: [2.9, 2.4], off: [0.25, 0.75] },
    { hx: [2.4, 2.9], off: [0.75, 0.25] },
    { hx: [2.6, 2.6, 2.3], off: [0.55, 0.55, 0.85] },
    { hx: [2.95, 2.2], off: [0.2, 0.95] },
    { hx: [2.3, 2.9, 2.5], off: [0.85, 0.25, 0.65] },
    { hx: [2.8, 2.3], off: [0.35, 0.85] },
    { hx: [2.5, 2.9, 2.2], off: [0.65, 0.25, 0.95] },
    { hx: [2.9, 2.5], off: [0.25, 0.65] },
    { hx: [2.2, 2.6, 2.9], off: [0.95, 0.55, 0.25] },
    { hx: [2.6, 2.9, 2.4], off: [0.55, 0.25, 0.75] },
  ];
  const B9: { hx: number[]; off: number[] }[] = [
    { hx: [2.9, 2.35, 2.7], off: [0.2, 0.8, 0.45] },
    { hx: [2.35, 2.7, 2.95], off: [0.8, 0.45, 0.2] },
    { hx: [2.7, 2.9, 2.3], off: [0.45, 0.2, 0.85] },
    { hx: [2.3, 2.55, 2.9], off: [0.85, 0.6, 0.2] },
    { hx: [2.95, 2.4, 2.6], off: [0.2, 0.7, 0.5] },
    { hx: [2.55, 2.9, 2.35], off: [0.6, 0.2, 0.8] },
    { hx: [2.9, 2.3, 2.65], off: [0.25, 0.85, 0.5] },
    { hx: [2.4, 2.65, 2.95], off: [0.7, 0.5, 0.2] },
    { hx: [2.65, 2.35, 2.85], off: [0.5, 0.8, 0.25] },
    { hx: [2.85, 2.5, 2.4], off: [0.25, 0.65, 0.8] },
  ];
  const B10: { hx: number[]; off: number[] }[] = [
    { hx: [2.55, 2.2], off: [0.2, 0.95] },
    { hx: [2.2, 2.55], off: [0.95, 0.2] },
    { hx: [2.45, 2.3], off: [0.35, 0.9] },
    { hx: [2.3, 2.45], off: [0.9, 0.35] },
    { hx: [2.6, 2.5], off: [0.5, 0.25] },
    { hx: [2.5, 2.6], off: [0.25, 0.5] },
    { hx: [2.35, 2.55], off: [0.75, 0.25] },
    { hx: [2.55, 2.35], off: [0.25, 0.75] },
    { hx: [2.6, 2.25], off: [0.4, 0.9] },
    { hx: [2.25, 2.6], off: [0.9, 0.4] },
    { hx: [2.95, 2.2], off: [0.15, 0.95] },
    { hx: [2.2, 2.95], off: [0.95, 0.15] },
    { hx: [2.8, 2.35], off: [0.3, 0.9] },
    { hx: [2.35, 2.8], off: [0.9, 0.3] },
    { hx: [2.6, 2.9], off: [0.5, 0.2] },
    { hx: [2.9, 2.6], off: [0.2, 0.5] },
    { hx: [2.45, 2.85], off: [0.75, 0.25] },
    { hx: [2.85, 2.45], off: [0.25, 0.75] },
    { hx: [2.7, 2.3], off: [0.4, 0.9] },
    { hx: [2.3, 2.7], off: [0.9, 0.4] },
  ];
  const rec = i < 10 ? B1[i] : i < 20 ? B2[i - 10] : i < 30 ? B3[i - 20] : i < 40 ? B4[i - 30] : i < 50 ? B5[i - 40] : i < 60 ? B6[i - 50] : i < 70 ? B7[i - 60] : i < 80 ? B7[i - 70] : i < 90 ? B9[i - 80] : B10[i - 90];
  const b1 = rec;
  const span = (k: number) => (sort && k === 0 ? { cx: -d0 * 1.5, hx: 1.85 } : sort && k === R - 1 ? { cx: 0, hx: 2.6 }
    : b1 ? { cx: -dir(k) * b1.off[k % b1.off.length], hx: b1.hx[k % b1.hx.length] }
    : { cx: -dir(k) * 0.55, hx: 2.55 });
  const surf = (k: number, x: number) => cy(k) + (x - span(k).cx) * Math.tan(-dir(k) * tl(k)) + 0.06 / Math.cos(tl(k));
  const xg = (k: number) => (sort && k === 0 ? -d0 * 0.3 : dir(k) * 1.6), sx = dir(R - 1);
  const statics: StaticDef[] = [{ x: -3.35, y: 0, hx: 0.1, hy: 5.2 }, { x: 3.35, y: 0, hx: 0.1, hy: 5.2 }];
  for (let k = 0; k < R; k++) statics.push({ x: span(k).cx, y: cy(k), hx: span(k).hx, hy: 0.06, rot: -dir(k) * tl(k) });
  let containers: Cont[];
  if (sort) { statics.push({ x: 0, y: -3.75, hx: 0.08, hy: 0.8 }); for (const s of [1, -1]) statics.push({ x: s * 2.1, y: -3.55, hx: 0.08, hy: 0.5 }, { x: s * 2.8, y: -4.05, hx: 0.7, hy: 0.08 }); containers = [{ x: d0 * 2.55, y: -3.45, hx: 0.8, hy: 0.5, color: 'blue' }, { x: -d0 * 2.55, y: -3.45, hx: 0.8, hy: 0.5, color: 'gold' }]; }
  else { statics.push({ x: sx * 1.6, y: -3.55, hx: 0.08, hy: 0.5 }, { x: sx * 2.55, y: -4.05, hx: 1.0, hy: 0.08 }); containers = [{ x: sx * 2.4, y: -3.45, hx: 1.15, hy: 0.75, color: 'blue' }]; }
  if (has('bounce')) { const px = -sx * 2.4; statics.push({ x: px, y: surf(R - 1, px) + 0.55, hx: 1.0, hy: 0.06, rot: -sx * 0.5, bounce: 1 }); } // kicks balls toward the container
  const pins: PinDef[] = ks.map((k, j) => ({ id: 'g' + k, x: xg(k), y: surf(k, xg(k)) + 0.43, halfLen: 0.45, dx: 0, dy: 1, ...(has('ordered') && j > 0 ? { after: 'g' + ks[j - 1] } : {}), ...(has('fragile') && j === ks.length - 1 ? { fragile: ks.length - 1 } : {}) }));
  if (door) { const x = flat ? -sx * 1.2 : sx * 0.2; pins.push({ id: 'door', x, y: surf(R - 1, x) + 0.43, halfLen: 0.45, dx: 0, dy: 1, door: { period: has('ordered') && has('magnet') ? 3.0 : 3.6, open: has('ordered') && has('magnet') ? 1.6 : 0.75, ...(i < 10 ? { link: 'g' + ks[0] } : {}) } }); }
  const balls: LevelDef['balls'] = [], nt = nb + ng;
  for (let j = 0; j < nt; j++) { const x = xg(0) - d0 * (0.34 + 0.44 * j); balls.push({ x, y: surf(0, x) + 0.28, color: (j < nb ? 'blue' : 'gold') as BallColor }); }
  if (red) {
    const od = 0.66 + 0.44 * (nt - 1), xd = xg(0) - d0 * od; pins.push({ id: 'd', x: xd, y: surf(0, xd) + 0.43, halfLen: 0.45, dx: 0, dy: 1, trap: true });
    for (let j = 0; j < red; j++) { const x = xg(0) - d0 * (od + 0.34 + 0.44 * j); balls.push({ x, y: surf(0, x) + 0.28, color: 'red' as BallColor }); }
  }
  const fields: Field[] = [], zone = { x: 0, y: surf(R - 1, 0) + 0.55, hx: 3.3, hy: 0.65 }; // forces act only on the flat last ramp strip
  if (has('wind')) {
    const fan = i >= 20 && i < 30, wk = 2.4, woff = 0;
    fields.push({ kind: 'wind', x: woff, y: surf(R - 1, 0) + 0.55, hx: fan ? 3.2 : 3.3, hy: 0.65, ax: sx * wk, ay: 0 });
  }
  // the magnet sits level with the ramp it acts on, so it pulls balls sideways instead of pressing them into the surface
  if (has('magnet')) fields.push({ kind: 'magnet', cx: sx * 1.7, cy: -3.3, k: 11, r: 13, color: 'blue', ...zone });
  if (sort) fields.push({ kind: 'magnet', cx: d0 * 2.9, cy: -2.1, k: 22, r: 15, color: 'blue', ...zone }, { kind: 'magnet', cx: -d0 * 2.9, cy: -2.1, k: 22, r: 15, color: 'gold', ...zone });
  const solution = ks.filter((_, j) => !(has('fragile') && j === ks.length - 1)).map((k) => 'g' + k);
  return { id: i + 1, name: '', world: w, ballRadius: 0.25, balls, statics, pins, container: containers[0], containers, fields, requiredBlue: nb, required: ng ? { blue: nb, gold: ng } : undefined,
    goal: { blue: nb, red, gold: ng, gates: G, time: 22 + 6 * R + (door ? 10 : 0) + (flat ? 8 : 0) }, solution, par: solution.length, mech: m };
}
export const LEVELS: LevelDef[] = Array.from({ length: 100 }, (_, i) => make(i));
 
