import type { MatId } from '../physics/Materials';
export type BallColor = 'blue' | 'red' | 'gold';
export interface Field { kind: 'wind' | 'magnet'; x?: number; y?: number; hx?: number; hy?: number; ax?: number; ay?: number; cx?: number; cy?: number; k?: number; r?: number; color?: BallColor }
export interface Cont { x: number; y: number; hx: number; hy: number; color: BallColor; mat?: MatId }
/** `mat` names the surface material; physics and colour both read it from physics/Materials.ts. */
export interface StaticDef { x: number; y: number; hx: number; hy: number; rot?: number; bounce?: number; mat?: MatId }
export interface PinDef { id: string; x: number; y: number; halfLen: number; dx: number; dy: number; trap?: boolean; after?: string; fragile?: number; door?: { period: number; open: number; link?: string } }
export interface LevelDef {
  id: number; name: string; ballRadius: number;
  balls: { x: number; y: number; color: BallColor }[];
  statics: StaticDef[]; pins: PinDef[];
  container: { x: number; y: number; hx: number; hy: number };
  requiredBlue: number;
  world?: number; goal?: { blue: number; red: number; gold?: number; gates: number; time: number }; solution?: string[];
  containers?: Cont[]; fields?: Field[]; mech?: string[]; par?: number; required?: Partial<Record<BallColor, number>>;
}
/* Solution: pull pin "a" (releases blue balls onto ramp), then pin "b" (releases them into the container).
   Never pull pin "c": it drops the red balls into the container and fails the level. */
export const LEVEL_1: LevelDef = {
  id: 1, name: 'First Pull', ballRadius: 0.25,
  balls: [
    { x: -3.4, y: 1.9, color: 'blue' }, { x: -2.8, y: 1.9, color: 'blue' }, { x: -2.2, y: 1.9, color: 'blue' },
    { x: 3.2, y: 0.95, color: 'red' }, { x: 3.9, y: 0.95, color: 'red' },
  ],
  statics: [
    { x: -4.55, y: 2.5, hx: 0.1, hy: 1.0 }, { x: -1.45, y: 2.6, hx: 0.1, hy: 0.9 },
    { x: -1.05, y: 0.34, hx: 3.55, hy: 0.06, rot: -0.12 },
    { x: 2.65, y: 1.4, hx: 0.1, hy: 0.7 }, { x: 4.6, y: 1.4, hx: 0.1, hy: 0.7 },
    { x: 2.75, y: -2.3, hx: 0.08, hy: 0.5 }, { x: 3.65, y: -2.85, hx: 1.0, hy: 0.08 }, { x: 4.6, y: -1.0, hx: 0.08, hy: 1.8 },
  ],
  pins: [
    { id: 'a', x: -2.75, y: 1.5, halfLen: 1.75, dx: 1, dy: 0 },
    { id: 'b', x: 1.3, y: 0.547, halfLen: 0.45, dx: 0, dy: 1 },
    { id: 'c', x: 3.9, y: 0.6, halfLen: 1.3, dx: 1, dy: 0 },
  ],
  container: { x: 3.68, y: -2.2, hx: 0.8, hy: 0.5 }, requiredBlue: 3,
};
 
