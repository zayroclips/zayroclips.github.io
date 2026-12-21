import { LANGS, STRINGS, STR_KEYS, TODO, dirOf, isLang, type Dir, type Lang, type StrKey } from './strings';
import { SAVE_KEY } from './Storage';

export { LANGS, STRINGS, STR_KEYS, TODO, dirOf, isLang, SAVE_KEY };
export type { Dir, Lang, StrKey };

/** Seconds the "add time" helper gives. The number lives here only; the strings read it as {n}. */
export const TIME_BONUS = 15;

let L: Lang = 'en';

/** Current language. */
export const getLang = (): Lang => L;
export const langInfo = (l: Lang = L) => LANGS.find((x) => x.code === l) ?? LANGS[0];

/**
 * Set the language and put `lang` / `dir` on <html> so the whole document (menu, worlds, HUD,
 * in-level note, tutorial cards) lays out for that language. Returns the language that was
 * actually applied - an unknown value (an old or hand-edited save) falls back to English.
 */
export const setLang = (l: Lang | string): Lang => {
  L = isLang(l) ? l : 'en';
  if (typeof document !== 'undefined') {
    const h = document.documentElement;
    h.lang = L;
    h.dir = dirOf(L);
  }
  return L;
};

/** The browser's language when it is one of ours (ar-EG -> ar); English for anything else. */
export const detectLang = (tag: string = typeof navigator === 'undefined' ? '' : navigator.language): Lang => {
  const base = String(tag || '').toLowerCase().split('-')[0];
  return isLang(base) ? base : 'en';
};

/**
 * Language for this load. A language the player picked before always wins - even English - and the
 * browser only decides on a first run, when the save has no `lang` yet.
 */
export const initialLang = (): Lang => {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(SAVE_KEY);
    const saved = JSON.parse(raw || '{}');
    if (isLang(saved?.lang)) return saved.lang;
  } catch { /* unreadable save: fall through to the browser */ }
  return detectLang();
};

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, n) => String(v[n] ?? (n === 'n' ? TIME_BONUS : '')));

/**
 * Translate `key`. While a language is still being written, its `TODO-XX` entries fall back to
 * English so the screen never shows a placeholder marker to a player.
 */
export const t = (k: string, v: Record<string, string | number> = {}): string => {
  const e = (STRINGS as Record<string, Record<Lang, string>>)[k];
  if (!e) return k; // unknown key: show it in dev instead of hiding the bug
  const s = e[L];
  return fill(s && !TODO.test(s) ? s : e.en, v);
};

/** How many keys a language already has, out of `STR_KEYS.length`. */
export const readyCount = (l: Lang): number => STR_KEYS.filter((k) => !TODO.test(STRINGS[k][l])).length;
/** Keys a language is still missing - the writing team's to-do list. */
export const pendingKeys = (l: Lang): StrKey[] => STR_KEYS.filter((k) => TODO.test(STRINGS[k][l]));

/** Fill every element that carries `data-k` (text), `data-kh` (html) or `data-a` (aria-label). */
export const applyStatic = () => {
  if (typeof document === 'undefined') return;
  document.querySelectorAll<HTMLElement>('[data-k]').forEach((e) => (e.textContent = t(e.dataset.k!)));
  document.querySelectorAll<HTMLElement>('[data-kh]').forEach((e) => (e.innerHTML = t(e.dataset.kh!)));
  document.querySelectorAll<HTMLElement>('[data-a]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.a!, { n: TIME_BONUS })));
  document.querySelectorAll<HTMLElement>('[data-at]').forEach((e) => e.setAttribute('title', t(e.dataset.at!)));
};
