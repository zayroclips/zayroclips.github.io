import type { Lang } from './i18n';
export interface Save { stars: number[]; coins: number; inv: { hint: number; time: number; skip: number }; wb: boolean[]; lang: Lang; sound: boolean; hq: boolean; seen: string[] }
const K = 'aetherpins3d.v2';
/** The localStorage key of the save, for code that needs to read the raw record (first-run language). */
export const SAVE_KEY = K;
const D = (): Save => ({ stars: Array(100).fill(0), coins: 60, inv: { hint: 0, time: 0, skip: 0 }, wb: [false, false, false], lang: 'en', sound: true, hq: true, seen: [] });
export const loadSave = (): Save => { try { const s = { ...D(), ...JSON.parse(localStorage.getItem(K) || '{}') }; if (s.stars.length !== 100) s.stars = D().stars; if (!Array.isArray(s.seen)) s.seen = []; return s; } catch { return D(); } };
export const writeSave = (s: Save) => { try { localStorage.setItem(K, JSON.stringify(s)); } catch { /* storage unavailable */ } };
 
