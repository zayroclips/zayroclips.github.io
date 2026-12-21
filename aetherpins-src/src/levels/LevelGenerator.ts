/** المستويات المئة النهائية — مولّدة ومتحقَّقة على محرك a7 (احتكاك ٠٫٠٨).
    البيانات نفسها فى levels100.ts؛ الملف ده بيفضل الواجهة اللى المشروع بيستورد منها
    (LEVELS + WORLDS) عشان محتاجين نغيّر ملف واحد بس لما المولّد يطلع نسخة جديدة. */
import type { LevelDef } from './LevelLoader';
import { LEVELS100 } from './levels100';

export const WORLDS = [[0, 33], [33, 66], [66, 100]];
export const MECH = (i: number): string[] => i < 10 ? ['gate', 'door'] : i < 20 ? ['ordered'] : i < 30 ? ['wind'] : i < 40 ? ['fragile'] : i < 50 ? ['magnet'] : i < 60 ? ['door'] : i < 70 ? ['sort'] : i < 80 ? ['wind', 'fragile'] : i < 90 ? ['magnet', 'door', 'ordered'] : ['bounce'];

export const LEVELS: LevelDef[] = LEVELS100 as unknown as LevelDef[];
