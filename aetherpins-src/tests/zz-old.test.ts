import { it } from 'vitest';
import { LEVELS } from './../src/levels/LevelGeneratorOld';
it('shapes of 81-92 (old generator)', () => {
  for (const L of LEVELS.filter((l) => l.id >= 81 && l.id <= 92)) {
    const ramps = L.statics.filter((s) => s.hy === 0.06 && s.hx > 1.2);
    const flat = ramps[ramps.length - 1] && Math.abs(ramps[ramps.length - 1].rot ?? 0) < 1e-9;
    console.log(`L${L.id} tiers=${ramps.length} pins=${L.pins.length} balls=${L.balls.length} blue=${L.requiredBlue} red=${L.balls.filter((b) => b.color === 'red').length} par=${L.par} flatLast=${flat} mech=${L.mech} cont=${L.containers?.length} fields=${L.fields?.map((f) => f.kind).join('+')}`);
  }
}, 600000);
