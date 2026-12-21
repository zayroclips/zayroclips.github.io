import { LevelDef } from './LevelLoader';
export function validateLevel(l: LevelDef): string[] {
  const e: string[] = [];
  if (new Set(l.pins.map((p) => p.id)).size !== l.pins.length) e.push('duplicate pin ids');
  if (l.pins.length < 1) e.push('need >= 1 pin');
  if (l.balls.filter((b) => b.color === 'blue').length < l.requiredBlue) e.push('not enough blue balls');
  if (l.requiredBlue < 1) e.push('no target');
  for (const p of l.pins) if (Math.abs(p.dx) + Math.abs(p.dy) !== 1) e.push(`pin ${p.id} axis must be unit axis-aligned`);
  for (const b of l.balls) if (Math.abs(b.x) > 5 || b.y > 4 || b.y < -3) e.push('ball outside board');
  return e;
}
 
