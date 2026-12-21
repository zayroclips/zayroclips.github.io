import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { LEVELS } from '../src/levels/LevelGenerator';
import { LANGS, STRINGS, STR_KEYS, TODO, detectLang, dirOf, getLang, initialLang, isLang, pendingKeys, readyCount, setLang, t, type Lang } from '../src/utils/i18n';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const walk = (dir: string): string[] =>
  readdirSync(join(ROOT, dir)).flatMap((f) => {
    const rel = join(dir, f);
    return statSync(join(ROOT, rel)).isDirectory() ? walk(rel) : [rel];
  });
const CODES = LANGS.map((l) => l.code);
const AR = /[\u0600-\u06FF]/;
const DEV = /[\u0900-\u097F]/;
const ph = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

describe('the string table', () => {
  it('has a value for every key in all five languages', () => {
    for (const k of STR_KEYS) for (const l of CODES) expect(String(STRINGS[k][l] ?? '').trim(), `${k}.${l}`).not.toBe('');
  });
  it('keeps the same {placeholders} in every language', () => {
    for (const k of STR_KEYS) {
      const en = ph(STRINGS[k].en);
      for (const l of CODES) expect(ph(STRINGS[k][l]), `${k}.${l} should use {${en}}`).toBe(en);
    }
  });
  it('writes Arabic in Arabic script and Hindi in Devanagari', () => {
    // The tagline is the brand line and stays in Latin letters in every language.
    const LATIN_OK = ['tag'];
    for (const k of STR_KEYS) {
      if (LATIN_OK.includes(k)) continue;
      if (!TODO.test(STRINGS[k].ar)) expect(AR.test(STRINGS[k].ar), `ar ${k}`).toBe(true);
      if (!TODO.test(STRINGS[k].hi)) expect(DEV.test(STRINGS[k].hi), `hi ${k}`).toBe(true);
    }
  });
  it('ships complete in all five languages', () => {
    for (const l of CODES) expect(pendingKeys(l), `${l} still missing`).toEqual([]);
  });
  it('has the same pending keys in every unfinished language (translations arrive as one set)', () => {
    const pending = pendingKeys('ar').join(',');
    for (const l of ['hi', 'tr', 'vi'] as Lang[]) expect(pendingKeys(l).join(','), l).toBe(pending);
    for (const l of CODES) expect(readyCount(l) + pendingKeys(l).length).toBe(STR_KEYS.length);
  });
  it('never shows a TODO marker to a player', () => {
    for (const l of CODES) {
      setLang(l);
      for (const k of STR_KEYS) expect(TODO.test(t(k)), `${l} ${k}`).toBe(false);
    }
    setLang('en');
  });
});

describe('switching language', () => {
  it('accepts the five languages and falls back to English for anything else', () => {
    for (const l of CODES) expect(setLang(l)).toBe(l);
    expect(setLang('fr')).toBe('en');
    expect(setLang(undefined as unknown as string)).toBe('en');
    expect(getLang()).toBe('en');
    expect(isLang('hi')).toBe(true);
    expect(isLang('xx')).toBe(false);
    expect(dirOf('ar')).toBe('rtl');
    for (const l of ['en', 'hi', 'tr', 'vi'] as Lang[]) expect(dirOf(l)).toBe('ltr');
  });
  it('falls back to the English text while a language is unfinished', () => {
    setLang('hi');
    for (const k of pendingKeys('hi')) expect(t(k)).toBe(STRINGS[k].en);
    setLang('en');
  });
});

describe('the language of the first run', () => {
  it('takes the browser language when it is one of ours, English for anything else', () => {
    expect(detectLang('ar-EG')).toBe('ar');
    expect(detectLang('ar')).toBe('ar');
    expect(detectLang('hi-IN')).toBe('hi');
    expect(detectLang('tr-TR')).toBe('tr');
    expect(detectLang('vi-VN')).toBe('vi');
    expect(detectLang('en-GB')).toBe('en');
    expect(detectLang('de-DE')).toBe('en');
    expect(detectLang('zh-Hant-TW')).toBe('en');
    expect(detectLang('')).toBe('en');
  });
  it('lets a saved choice win over the browser, even when that choice is English', () => {
    const store = (raw: string | null) => { (globalThis as { localStorage?: unknown }).localStorage = { getItem: () => raw }; };
    store('{"lang":"hi"}'); expect(initialLang()).toBe('hi');
    store('{"lang":"ar","coins":60}'); expect(initialLang()).toBe('ar');
    store('{"lang":"en"}'); expect(initialLang()).toBe('en');
    store('{"stars":[]}'); expect(initialLang()).toBe('en'); // no choice stored -> browser (none in node)
    store('{"lang":"fr"}'); expect(initialLang()).toBe('en'); // unknown value -> browser, not French
    store('not json'); expect(initialLang()).toBe('en');
    store(null); expect(initialLang()).toBe('en');
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });
});

describe('every key the game asks for exists', () => {
  const sources = walk('src').filter((f) => f.endsWith('.ts'));
  const used = new Set<string>();
  for (const f of sources) for (const m of read(f).matchAll(/\bt\(\s*'([a-z0-9_]+)'\s*(?=[,)])/g)) used.add(m[1]);

  it('has a string for every literal t(\'…\') key in src', () => {
    expect(used.size).toBeGreaterThan(15);
    for (const k of used) expect(STRINGS[k as keyof typeof STRINGS], `missing string for t('${k}')`).toBeTruthy();
  });
  it('has a string for every data-k / data-kh / data-a key in index.html', () => {
    const html = read('index.html');
    const keys = [...html.matchAll(/data-(?:k|kh|a)="([a-z0-9_]+)"/g)].map((m) => m[1]);
    expect(keys.length).toBeGreaterThan(20);
    for (const k of keys) expect(STRINGS[k as keyof typeof STRINGS], `index.html asks for "${k}"`).toBeTruthy();
  });
  it('covers the key families the code builds at runtime', () => {
    const mech = ['trap', 'ordered', 'wind', 'fragile', 'magnet', 'door', 'sort', 'bounce'];
    const items = ['hint', 'time', 'skip'];
    const need = [
      ...mech.map((m) => 'tt_' + m), ...mech.map((m) => 'td_' + m),
      ...mech.filter((m) => m !== 'trap').map((m) => 'mn_' + m),
      'mn_gate', 'mn_door_timed',
      ...items.map((i) => 'h_' + i), ...items.map((i) => 'd_' + i),
      'w0', 'w1', 'w2', 'level', 'on', 'off', 'sound', 'gfx',
      'f_wrong', 'f_red', 'f_lost', 'f_trap',
    ];
    for (const k of need) expect(STRINGS[k as keyof typeof STRINGS], `missing "${k}"`).toBeTruthy();
  });
});

describe('mechanic explanations are translated', () => {
  const mechs = new Set<string>();
  LEVELS.forEach((l) => {
    (l.mech ?? []).forEach((m) => m !== 'gate' && mechs.add(m));
    if (l.goal?.red) mechs.add('trap');
  });
  it('every mechanic used by a level has a card title, text and level note in all five languages', () => {
    expect(mechs.size).toBeGreaterThanOrEqual(8);
    for (const k of mechs)
      for (const lang of CODES) {
        setLang(lang);
        for (const key of ['tt_' + k, 'td_' + k, ...(k === 'trap' ? [] : ['mn_' + k])]) {
          const v = t(key);
          expect(v, `${lang} ${key}`).not.toBe(key);
          const ar = (STRINGS as Record<string, Record<Lang, string>>)[key].ar;
          if (lang === 'ar' && !TODO.test(ar)) expect(AR.test(v), `${key} is Arabic`).toBe(true);
        }
      }
    setLang('en');
  });
  it('first level of each mechanic is where the intro card appears', () => {
    const first: Record<string, number> = {};
    LEVELS.forEach((l) =>
      [...(l.mech ?? []), ...(l.goal?.red ? ['trap'] : [])].forEach((m) => {
        if (!(m in first)) first[m] = l.id;
      }),
    );
    expect(Object.keys(first).length).toBeGreaterThanOrEqual(9); // gate + 8 explained elements
  });
});

describe('no text is hard-coded in the markup', () => {
  it('index.html has no visible English left except the brand name', () => {
    const html = read('index.html');
    const body = html.split('<body>')[1] ?? '';
    const text = body
      .replace(/<script[\s\S]*?<\/script>/g, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/AETHERPINS 3D/g, '')
      .replace(/[^A-Za-z]+/g, '')
      .trim();
    expect(text, 'this text belongs in src/utils/strings.ts, read through t()').toBe('');
  });
  it('keys the win screen buttons in the markup', () => {
    const html = read('index.html');
    const end = html.slice(html.indexOf('id="scr-end"'), html.indexOf('id="scr-tut"'));
    const buttons = [...end.matchAll(/<button[^>]*>/g)].map((m) => m[0]);
    expect(buttons.length).toBeGreaterThanOrEqual(5);
    for (const b of buttons) expect(b, b).toContain('data-k=');
  });
  it('keeps the "·" separator the Worlds screen splits on', () => {
    for (const l of CODES) for (const k of ['w0', 'w1', 'w2'] as const) expect(STRINGS[k][l].includes('·'), `${k}.${l}`).toBe(true);
  });
  it('keeps the how-to list well formed in every language', () => {
    for (const l of CODES) {
      const v = STRINGS.howl[l];
      expect([...v.matchAll(/<li>/g)].length, `howl.${l} should have 4 items`).toBe(4);
      expect([...v.matchAll(/<b[ >]/g)].length, `howl.${l} <b> open`).toBe([...v.matchAll(/<\/b>/g)].length);
      expect([...v.matchAll(/<li>/g)].length, `howl.${l} </li>`).toBe([...v.matchAll(/<\/li>/g)].length);
    }
  });
});
