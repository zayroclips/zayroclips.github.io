/** Surface materials.
 *
 *  A level is built from a stack of ramps ("tiers"). Each tier carries one material, so the ball
 *  drops from wood onto stone onto metal inside the same level instead of sliding down two identical
 *  steps. A material is a physics contract (friction + restitution) plus the colour the renderer uses.
 *
 *  Friction is the part that changes play: a ball rolls at 5/7 g·sinθ on a grippy surface and up to
 *  g·sinθ on ice, so ice runs ~1.4x faster than wood over the same ramp. Restitution changes how a
 *  ball leaves a lip. Both are tuned inside a band that keeps every level winnable; the 4100-play
 *  simulation is the judge (tests/Block.test.ts).
 */
export type MatId = 'wood' | 'stone' | 'metal' | 'ice';

export interface MatDef {
  id: MatId;
  /** collider friction */
  friction: number;
  /** collider restitution */
  restitution: number;
  /** surface colour (sRGB hex) */
  color: number;
  /** material names must stay consistent everywhere: one source for UI, i18n and the renderer */
  name: { en: string; ar: string };
}

export const MATS: Record<MatId, MatDef> = {
  wood: { id: 'wood', friction: 0.72, restitution: 0.08, color: 0x4f3622, name: { en: 'Wood', ar: 'خشب' } },
  stone: { id: 'stone', friction: 0.88, restitution: 0.04, color: 0x373c43, name: { en: 'Stone', ar: 'حجر' } },
  metal: { id: 'metal', friction: 0.34, restitution: 0.34, color: 0x333c47, name: { en: 'Metal', ar: 'معدن' } },
  ice: { id: 'ice', friction: 0.06, restitution: 0.12, color: 0x194150, name: { en: 'Ice', ar: 'تلج' } },
};

export const MAT_IDS: MatId[] = ['wood', 'stone', 'metal', 'ice'];

/** ball colours the surface has to stay readable against (rendering/Materials.ts BALL_COLORS) */
export const BALL_HEX = { blue: 0x35a2ff, red: 0xff4a5e, gold: 0xffc83d } as const;

const chan = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};
/** WCAG relative luminance */
export const luminance = (hex: number) => 0.2126 * chan((hex >> 16) & 255) + 0.7152 * chan((hex >> 8) & 255) + 0.0722 * chan(hex & 255);
/** WCAG contrast ratio, 1..21 */
export const contrast = (a: number, b: number) => {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};
/** every material surface must keep the ball readable: at least this ratio against all ball colours */
export const MIN_CONTRAST = 3;

/** worst-case contrast of a material against the three ball colours */
export const worstContrast = (id: MatId) => Math.min(...(Object.values(BALL_HEX) as number[]).map((h) => contrast(MATS[id].color, h)));

/** Each world has its own material vocabulary; a level draws its tiers from it without repeating a material. */
export const WORLD_MATS: MatId[][] = [
  ['stone', 'wood', 'ice'], // world 1 · Crystal Meadow
  ['metal', 'stone', 'ice'], // world 2 · Neon Foundry
  ['metal', 'stone', 'wood', 'ice'], // world 3 · Void Temple
];

/** Material per tier for a level: the palette rotated per level so two levels never open the same way. */
export const tierMats = (world: number, tiers: number, levelIndex: number): MatId[] => {
  const pal = WORLD_MATS[Math.max(0, Math.min(WORLD_MATS.length - 1, world))];
  const rot = levelIndex % pal.length;
  return Array.from({ length: tiers }, (_, k) => pal[(rot + k) % pal.length]);
};
