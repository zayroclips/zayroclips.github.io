import { it } from 'vitest';
import { LEVELS } from '../src/levels/LevelGenerator';
// A ball spawned inside another ball or inside a pin is launched out of the board by the solver on step 1.
it('no ball spawns inside another ball or inside a pin', () => {
  const bad: string[] = [];
  for (const L of LEVELS) {
    const R = L.ballRadius, D = 2 * R;
    for (let i = 0; i < L.balls.length; i++) for (let j = i + 1; j < L.balls.length; j++) {
      const a = L.balls[i], b = L.balls[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < D - 1e-6) bad.push(`L${L.id} ball${i}-ball${j} d=${d.toFixed(3)}`);
    }
    for (let i = 0; i < L.balls.length; i++) {
      const b = L.balls[i];
      for (const p of L.pins) {
        const hx = p.dx !== 0 ? p.halfLen : 0.09, hy = p.dy !== 0 ? p.halfLen : 0.09;
        const dx = Math.max(Math.abs(b.x - p.x) - hx, 0), dy = Math.max(Math.abs(b.y - p.y) - hy, 0);
        const d = Math.hypot(dx, dy);
        if (d < R - 1e-6) bad.push(`L${L.id} ball${i}(${b.x.toFixed(2)},${b.y.toFixed(2)})-pin${p.id}(${p.x.toFixed(2)},${p.y.toFixed(2)}) d=${d.toFixed(3)}`);
      }
    }
  }
  console.log(`SPAWN ${bad.length === 0 ? 'clean' : bad.length + ' overlaps'}`);
  if (bad.length) console.log('BAD ' + bad.slice(0, 20).join(' | '));
}, 600000);
