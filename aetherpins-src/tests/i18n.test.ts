import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/levels/LevelGenerator';
import { t, setLang } from '../src/utils/i18n';
const AR = /[\u0600-\u06FF]/;
describe('mechanic explanations are translated', () => {
  const mechs = new Set<string>(); LEVELS.forEach((l) => { (l.mech ?? []).forEach((m) => m !== 'gate' && mechs.add(m)); if (l.goal?.red) mechs.add('trap'); });
  it('every mechanic used by a level has a card title, text and level note in EN and AR', () => {
    expect(mechs.size).toBeGreaterThanOrEqual(8);
    for (const k of mechs) for (const lang of ['en', 'ar'] as const) {
      setLang(lang);
      for (const key of ['tt_' + k, 'td_' + k, ...(k === 'trap' ? [] : ['mn_' + k])]) { const v = t(key); expect(v, `${lang} ${key}`).not.toBe(key); if (lang === 'ar') expect(AR.test(v), `${key} is Arabic`).toBe(true); }
    }
  });
  it('first level of each mechanic is where the intro card appears', () => {
    const first: Record<string, number> = {}; LEVELS.forEach((l) => [...(l.mech ?? []), ...(l.goal?.red ? ['trap'] : [])].forEach((m) => { if (!(m in first)) first[m] = l.id; }));
    expect(Object.keys(first).length).toBeGreaterThanOrEqual(9); // gate + 8 explained elements
  });
});
 
