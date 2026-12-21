import { it, beforeAll } from 'vitest';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { Game } from '../src/core/Game';
import { LEVELS } from '../src/levels/LevelGenerator';
beforeAll(async () => { await PhysicsWorld.init(); });
const DT = 1 / 60;
it('diag 76/79', () => {
  for (const id of [76, 79]) {
    const L = LEVELS[id - 1]; const g = new Game(L);
    for (let i = 0; i < 120; i++) g.tick(DT);
    const pend = [...(L.solution ?? [])];
    for (let pass = 0; pass < 4 && pend.length; pass++) for (const p of [...pend]) { if (!g.beginPull(p)) continue; g.dragPin(p, 99); for (let i = 0; i < 24; i++) g.tick(DT); pend.splice(pend.indexOf(p), 1); }
    for (let i = 0; i < 90 * 60 && g.state === 'playing'; i++) g.tick(DT);
    const left = g.balls.filter((b) => !b.collected).map((b) => { const p = b.body.translation(); return b.color + '@(' + p.x.toFixed(2) + ',' + p.y.toFixed(2) + ')'; });
    console.log('L' + id + ' state=' + g.state + ' blue=' + g.collectedBlue + '/' + L.requiredBlue + ' cont=' + JSON.stringify(L.container) + ' left=' + left.join(' '));
  }
}, 200000);
