import { it, beforeAll } from 'vitest';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { LEVELS } from '../src/levels/LevelGenerator';
beforeAll(async () => { await PhysicsWorld.init(); });
it('zones', () => {
  for (const id of [84, 88]) {
    const L = LEVELS[id - 1];
    console.log('L' + id + ' fields=' + JSON.stringify(L.fields) + ' staticsNear=' + JSON.stringify(L.statics.filter((s) => s.y < -0.8 && s.y > -1.8)));
  }
}, 60000);
