import { it, beforeAll } from 'vitest';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { Game } from '../src/core/Game';
import { LEVELS } from '../src/levels/LevelGenerator';
// Where a magnet's pull exactly cancels a ramp's slope, a ball can sit for ever. Measure how close any ball's
// actual path comes to such a point on every magnet level.
beforeAll(async () => { await PhysicsWorld.init(); });
const DT = 1 / 60, G = 9.81;
const run = (g: Game, s: number) => { for (let i = 0; i < Math.round(s / DT); i++) g.tick(DT); };
it('distance from the magnet/slope balance point to every ball path', () => {
  const rows: { id: number; minD: number; at: string }[] = [];
  for (const L of LEVELS) {
    const mags = (L.fields ?? []).filter((f) => f.kind === 'magnet');
    if (!mags.length) continue;
    const ramps = L.statics.filter((s) => s.hy === 0.06 && s.hx > 1.2);
    const pts: { x: number; y: number }[] = [];
    for (const r of ramps) {
      const rot = r.rot ?? 0, th = Math.abs(rot), dir = rot > 0 ? -1 : 1; // downhill direction on x
      const cx = r.x, hx = r.hx, cy = r.y;
      const surf = (x: number) => cy + (x - cx) * Math.tan(rot) + 0.06 / Math.cos(th);
      let prev: number | null = null;
      for (let x = cx - hx + 0.05; x <= cx + hx - 0.05; x += 0.02) {
        const y = surf(x) + 0.25;
        let ax = 0;
        for (const f of mags) {
          const dx = (f.cx ?? 0) - x, dy = (f.cy ?? 0) - y, d = Math.hypot(dx, dy);
          if (d < (f.r ?? 0) && d > 0.05) ax += (f.k ?? 0) * (1 - d / (f.r ?? 1)) * (dx / d);
        }
        // gravity along the slope, horizontal component (rolling ball: 5/7 g sin)
        const f2 = ax + dir * (5 / 7) * G * Math.sin(th) * Math.cos(th);
        if (prev !== null && Math.sign(f2) !== Math.sign(prev)) pts.push({ x, y });
        prev = f2;
      }
    }
    if (!pts.length) continue;
    const g = new Game(L); run(g, 2);
    const pend = [...(L.solution ?? [])];
    const samples: { x: number; y: number; v: number }[] = [];
    for (let pass = 0; pass < 4 && pend.length; pass++) for (const id of [...pend]) {
      if (!g.beginPull(id)) continue;
      g.dragPin(id, 99);
      for (let i = 0; i < 0.4 / DT; i++) { g.tick(DT); if (i % 3 === 0) for (const b of g.balls) { const p = b.body.translation(), vv = b.body.linvel(); samples.push({ x: p.x, y: p.y, v: Math.hypot(vv.x, vv.y) }); } }
      pend.splice(pend.indexOf(id), 1);
    }
    for (let i = 0; i < 60 / DT && g.state === 'playing'; i++) { g.tick(DT); if (i % 3 === 0) for (const b of g.balls) { const p = b.body.translation(), vv = b.body.linvel(); samples.push({ x: p.x, y: p.y, v: Math.hypot(vv.x, vv.y) }); } }
    let slow = 99, at = '';
    const queued = (s: { x: number; y: number }) => L.pins.some((pn) => Math.abs(s.x - pn.x) < 0.8 && Math.abs(s.y - pn.y) < 1.25);
    for (const q of pts) for (const s of samples) { if (queued(s)) continue; const d = Math.hypot(q.x - s.x, q.y - s.y); if (d < 0.25 && s.v < slow) { slow = s.v; at = `(${s.x.toFixed(2)},${s.y.toFixed(2)})`; } }
    rows.push({ id: L.id, minD: +slow.toFixed(2), at });
  }
  rows.sort((a, b) => a.minD - b.minD);
  console.log(`BALANCE levels=${rows.length} slowUnder0.15=${rows.filter((r) => r.minD < 0.15).map((r) => `L${r.id}:${r.minD}`).join(',') || 'none'}`);
  console.log('CLOSEST ' + rows.slice(0, 8).map((r) => `L${r.id}:${r.minD}${r.at}`).join(' '));
}, 3600000);
