import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { LANGS, STRINGS, STR_KEYS, TODO, readyCount, type Lang } from '../src/utils/i18n';

/**
 * The key list the writing team translates from. It is generated from src/utils/strings.ts so it
 * can never drift from the game: `npm run i18n:report` rewrites it, and the test fails when the
 * committed copy is out of date.
 */
const ROOT = process.cwd();
const CODES = LANGS.map((l) => l.code);

const GROUPS: { area: string; where: string; keys: string[] }[] = [
  { area: 'Main screen', where: 'Menu card on the first screen', keys: ['play', 'cont', 'worlds', 'shop', 'how', 'settings', 'tag'] },
  { area: 'Navigation buttons', where: 'Buttons that move between screens', keys: ['back', 'ok', 'next', 'replay', 'resume', 'restart', 'menu'] },
  { area: 'Top bar (HUD)', where: 'While a level is running', keys: ['level', 'pulls', 'blue', 'gold', 'time', 'coins'] },
  { area: 'Worlds screen', where: 'World tabs and world summary', keys: ['w0', 'w1', 'w2'] },
  { area: 'Shop', where: 'Shop screen', keys: ['buy', 'h_hint', 'h_time', 'h_skip', 'd_hint', 'd_time', 'd_skip'] },
  { area: 'Settings', where: 'Settings screen', keys: ['sound', 'on', 'off', 'gfx', 'hi', 'lo', 'reset', 'sure'] },
  { area: 'How to play', where: 'How-to-play screen', keys: ['howl', 'mechh'] },
  {
    area: 'Element cards',
    where: 'Popup the first time an element appears, and the list on the how-to screen',
    keys: ['tt_trap', 'td_trap', 'tt_ordered', 'td_ordered', 'tt_wind', 'td_wind', 'tt_fragile', 'td_fragile', 'tt_magnet', 'td_magnet', 'tt_door', 'td_door', 'tt_sort', 'td_sort', 'tt_bounce', 'td_bounce'],
  },
  {
    area: 'In-level note',
    where: 'The line under the board during a level',
    keys: ['note', 'note2', 'noteR', 'noteS', 'noteP', 'mn_gate', 'mn_ordered', 'mn_wind', 'mn_fragile', 'mn_magnet', 'mn_door', 'mn_door_timed', 'mn_sort', 'mn_bounce'],
  },
  { area: 'New element banner', where: 'Heading of the new-element popup', keys: ['tutnew'] },
  { area: 'End of level', where: 'Win / fail card', keys: ['won', 'allw', 'fail', 'c1', 'c2', 'c3r', 'earn', 'wbonus', 'f_wrong', 'f_red', 'f_lost', 'f_trap'] },
  { area: 'Ads', where: 'Rewarded ad on the end-of-level screen', keys: ['ad_watch', 'ad_unavailable', 'ad_thanks'] },
  { area: 'Pause', where: 'Pause screen', keys: ['paused'] },
  { area: 'Screen reader', where: 'aria-label of icon-only buttons - never shown on screen', keys: ['a_hint', 'a_time', 'a_skip', 'a_pause', 'a_restart', 'a_lang', 'a_close'] },
  { area: 'Errors', where: 'Only if the game fails to start', keys: ['err_start'] },
];

const cell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const ph = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).join(' ');

const csv = () => {
  const head = ['area', 'where', 'key', 'placeholders', ...CODES, 'missing'];
  const rows = [head.join(',')];
  for (const g of GROUPS)
    for (const k of g.keys) {
      const e = STRINGS[k as keyof typeof STRINGS];
      const missing = CODES.filter((l) => TODO.test(e[l as Lang]));
      rows.push([g.area, g.where, k, ph(e.en), ...CODES.map((l) => e[l as Lang]), missing.join(' ')].map(cell).join(','));
    }
  return '\ufeff' + rows.join('\r\n') + '\r\n';
};

const md = () => {
  const out: string[] = [];
  out.push('# AETHERPINS - every text key in the game');
  out.push('');
  out.push('Generated from `src/utils/strings.ts` by `npm run i18n:report`. Do not edit by hand.');
  out.push('Translate the **English** column. Keep `{placeholders}` exactly as they are, and keep the `·` in the world names.');
  out.push('');
  out.push('| Language | Ready | Missing |');
  out.push('| --- | --- | --- |');
  for (const l of LANGS) out.push(`| ${l.name} (${l.code}${l.dir === 'rtl' ? ', RTL' : ''}) | ${readyCount(l.code)} | ${STR_KEYS.length - readyCount(l.code)} |`);
  out.push('');
  for (const g of GROUPS) {
    out.push(`## ${g.area}`);
    out.push('');
    out.push(`_${g.where}_`);
    out.push('');
    out.push('| Key | English | Placeholders |');
    out.push('| --- | --- | --- |');
    for (const k of g.keys) {
      const e = STRINGS[k as keyof typeof STRINGS];
      out.push(`| \`${k}\` | ${e.en.replace(/\|/g, '\\|')} | ${ph(e.en) || '-'} |`);
    }
    out.push('');
  }
  return out.join('\n');
};

describe('the key list the writing team works from', () => {
  it('documents every key exactly once', () => {
    const seen = GROUPS.flatMap((g) => g.keys);
    expect(seen.length).toBe(STR_KEYS.length);
    expect([...seen].sort()).toEqual([...STR_KEYS].sort());
    for (const g of GROUPS) {
      expect(g.area.trim()).not.toBe('');
      expect(g.where.trim()).not.toBe('');
    }
  });
  it('is up to date with src/utils/strings.ts', () => {
    const dir = join(ROOT, 'docs');
    const files: [string, string][] = [
      [join(dir, 'i18n-keys.csv'), csv()],
      [join(dir, 'i18n-keys.md'), md()],
    ];
    if (process.env.I18N_REPORT) {
      if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
      for (const [p, body] of files) writeFileSync(p, body, 'utf8');
      return;
    }
    for (const [p, body] of files) {
      const name = p.slice(ROOT.length + 1);
      if (!existsSync(p)) throw new Error(`${name} is missing - run: npm run i18n:report`);
      expect(readFileSync(p, 'utf8'), `${name} is out of date - run: npm run i18n:report`).toBe(body);
    }
  });
});
