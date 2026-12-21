# i18n decisions (recorded, not bugs)

## The tagline stays in Latin letters
`tag` = **THINK. PULL. SOLVE.** is the brand line. The writing team (Sofia, 21 Dec 2026) left it in
Latin letters in all five languages on purpose, next to the title **AETHERPINS 3D**, which is not
translated either. A player seeing it in Arabic or Hindi is seeing the intended brand line, not a
missing translation. The test `writes Arabic in Arabic script and Hindi in Devanagari` lists `tag`
in `LATIN_OK` for that reason.

## `Esc` stays Latin
The how-to line in every language names the keyboard key `Esc`. It is a key name, not a word.

## One tick in the language menu
The tick marks the language you are **in**, not the languages that are finished. When every
language is translated, a tick per language told the player nothing (review of build a4).

## The number in the time texts lives in one place
`TIME_BONUS` in `src/utils/i18n.ts` is the only copy of the 15 seconds. `h_time`, `d_time` and
`a_time` read it as `{n}`, and `t()` falls back to the constant when a caller forgets to pass it.

## The in-level note box is not a language defect
At 360x640 the note box is 56 px tall and the note needs 75-155 px depending on the level, in
English as much as in Arabic. It is the box height (hint / `fit()` work), not the translations.
