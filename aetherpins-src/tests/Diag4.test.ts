import { it, beforeAll } from 'vitest';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { Game } from '../src/core/Game';
import { LEVELS } from '../src/levels/LevelGenerator';
beforeAll(async () => { await PhysicsWorld.init(); });
const DT = 1 / 60;
const run = (g: Game, s: number) => { for (let i = 0; i < Math.round(s / DT); i++) g.tick(DT); };
it('traces one level', () => {
  const id = Number(process.env.LEVEL ?? 1);
  const L = LEVELS.find((l) => l.id === id)!;
  console.log('SHAPE', JSON.stringify({ id: L.id, par: L.par, balls: L.balls.length, pins: L.pins.map((p) => p.id).join(','),
    ramps: L.statics.filter((s) => s.hy === 0.06 && s.hx > 1.2).map((s) => `y=${s.y.toFixed(2)} cx=${s.x.toFixed(2)} hx=${s.hx.toFixed(2)} rot=${(s.rot ?? 0).toFixed(2)} ${s.mat}`),
    cont: L.container, sol: L.solution }));
  const g = new Game(L); run(g, 2);
  for (const pid of L.solution ?? []) {
    if (!g.beginPull(pid)) { console.log('CANNOT PULL', pid); continue; }
    g.dragPin(pid, 99); run(g, Number(process.env.DELAY ?? 0.6));
    console.log('after pull', pid, 'collected', JSON.stringify(g.collected), 'left', g.balls.filter((b) => !b.collected).length);
  }
  let last = '';
  for (let i = 0; i < 60 / DT && g.state === 'playing'; i++) { g.tick(DT); const s = JSON.stringify(g.collected); if (s !== last) { last = s; console.log('t=' + g.elapsed.toFixed(0), s); } }
  console.log('END', g.state, g.failReason, JSON.stringify(g.collected), 't', g.elapsed.toFixed(0));
  console.log('PINS', g.pins.map((p) => `${p.def.id} body=${p.body ? 'y' : 'gone'} disp=${p.disp.toFixed(2)} travel=${p.travel.toFixed(2)} drag=${p.dragging} rem=${p.removed}`).join(' | '));
  console.log('ALL', g.balls.map((b) => { const q = b.body.translation(); return `${b.id}${b.collected ? '*' : ''}(${q.x.toFixed(2)},${q.y.toFixed(2)})`; }).join(' '));
  console.log('LEFT', g.balls.filter((b) => !b.collected).map((b) => { const p = b.body.translation(); return `(${p.x.toFixed(2)},${p.y.toFixed(2)})`; }).join(' '));
}, 600000);
