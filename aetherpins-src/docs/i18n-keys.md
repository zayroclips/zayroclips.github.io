# AETHERPINS - every text key in the game

Generated from `src/utils/strings.ts` by `npm run i18n:report`. Do not edit by hand.
Translate the **English** column. Keep `{placeholders}` exactly as they are, and keep the `·` in the world names.

| Language | Ready | Missing |
| --- | --- | --- |
| English (en) | 95 | 0 |
| Arabic (ar, RTL) | 95 | 0 |
| Hindi (hi) | 95 | 0 |
| Turkish (tr) | 95 | 0 |
| Vietnamese (vi) | 95 | 0 |

## Main screen

_Menu card on the first screen_

| Key | English | Placeholders |
| --- | --- | --- |
| `play` | ▶ Play | - |
| `cont` | ▶ Continue | - |
| `worlds` | Worlds | - |
| `shop` | Shop | - |
| `how` | How to play | - |
| `settings` | Settings | - |
| `tag` | THINK. PULL. SOLVE. | - |

## Navigation buttons

_Buttons that move between screens_

| Key | English | Placeholders |
| --- | --- | --- |
| `back` | ← Back | - |
| `ok` | Got it | - |
| `next` | Next level ▶ | - |
| `replay` | ↻ Replay | - |
| `resume` | ▶ Resume | - |
| `restart` | ↻ Restart | - |
| `menu` | Main menu | - |

## Top bar (HUD)

_While a level is running_

| Key | English | Placeholders |
| --- | --- | --- |
| `level` | Level {n} | n |
| `pulls` | Pins out | - |
| `blue` | Blue | - |
| `gold` | Gold | - |
| `time` | Time | - |
| `coins` | Coins | - |

## Worlds screen

_World tabs and world summary_

| Key | English | Placeholders |
| --- | --- | --- |
| `w0` | World 1 · Crystal Meadow | - |
| `w1` | World 2 · Neon Foundry | - |
| `w2` | World 3 · Void Temple | - |

## Shop

_Shop screen_

| Key | English | Placeholders |
| --- | --- | --- |
| `buy` | Buy | - |
| `h_hint` | 💡 Hint | - |
| `h_time` | ⏱ +{n} s | n |
| `h_skip` | ⏭ Skip | - |
| `d_hint` | Highlights the next pin to pull (caps that level at ★★). | - |
| `d_time` | Adds {n} s to the ★★★ time limit. | n |
| `d_skip` | Skips one level (★ only, no coins). | - |

## Settings

_Settings screen_

| Key | English | Placeholders |
| --- | --- | --- |
| `sound` | Sound: {v} | v |
| `on` | On | - |
| `off` | Off | - |
| `gfx` | Graphics: {v} | v |
| `hi` | High | - |
| `lo` | Low (faster) | - |
| `reset` | Reset progress | - |
| `sure` | Tap again to confirm | - |

## How to play

_How-to-play screen_

| Key | English | Placeholders |
| --- | --- | --- |
| `howl` | <li>Drag a <b style="color:#ffd36b">golden pin</b> along its length to pull it out.</li><li>Open the way so the <b class="blue">blue balls</b> reach the <b style="color:#37e6a0">green container</b>.</li><li>Never pull the pin holding the <b class="red">red balls</b>.</li><li>★ complete · ★★ no aborted pulls · ★★★ beat the clock. Esc pauses.</li> | - |
| `mechh` | New elements | - |

## Element cards

_Popup the first time an element appears, and the list on the how-to screen_

| Key | English | Placeholders |
| --- | --- | --- |
| `tt_trap` | Trap pin | - |
| `td_trap` | Some pins hold red balls. Never pull the pin holding them — the level fails at once. Red balls must stay out of the container. | - |
| `tt_ordered` | Locked pins | - |
| `td_ordered` | Grey pins are locked. Pull the golden pin first — each lock opens once the pin before it is out. | - |
| `tt_wind` | Wind | - |
| `td_wind` | Moving arrows over the flat ramp show wind. It carries the balls that land there toward the container — pull the pin, then wait. | - |
| `tt_fragile` | Cracked pin | - |
| `td_fragile` | The reddish cracked pin cannot be pulled. It breaks by itself after you pull the other pin(s), so pull those first. | - |
| `tt_magnet` | Magnet | - |
| `td_magnet` | The glowing purple orb pulls the blue balls along the flat ramp toward it. Pull the pin and let the magnet do the rest. | - |
| `tt_door` | Timed door | - |
| `td_door` | The cyan door opens and closes on its own — you cannot pull it. Balls wait behind it until it opens. | - |
| `tt_sort` | Two containers | - |
| `td_sort` | Blue balls go to the green container, gold balls to the yellow one. Colour magnets sort them along the flat ramp; a ball in the wrong container fails the level. | - |
| `tt_bounce` | Bouncy pad | - |
| `td_bounce` | The orange pad bounces balls far across the flat ramp. Pull the pin and the balls are kicked into the container. | - |

## In-level note

_The line under the board during a level_

| Key | English | Placeholders |
| --- | --- | --- |
| `note` | 🎯 Drop all {b} blue balls into the green container. | b |
| `note2` | 🎯 Sort {b} blue and {g} gold balls into the matching containers. | b g |
| `noteR` |  ⚠ Never pull the pin holding the {r} red ball(s). | r |
| `noteS` | ★★ no aborted pulls · ★★★ finish within {n} s | n |
| `noteP` | 📌 Minimum pulls: {n} | n |
| `mn_gate` | Pull the golden pin to release the balls. | - |
| `mn_ordered` | 🔒 Locked pins open in order — pull the unlocked one first. | - |
| `mn_wind` | 💨 Wind blows along the flat ramp and carries the balls. | - |
| `mn_fragile` | 🧱 The cracked pin cannot be pulled — it breaks by itself after you pull the other pin(s). | - |
| `mn_magnet` | 🧲 A magnet drags the blue balls along the flat ramp. | - |
| `mn_door` | 🚪 The gate is shut. Pull its pin and it opens — let go and it closes again. | - |
| `mn_door_timed` | 🚪 The door opens and closes on its own — wait for your turn. | - |
| `mn_sort` | 🎨 Sort: blue → green container, gold → yellow container. | - |
| `mn_bounce` | 🟠 A bouncy pad kicks the balls across the flat ramp. | - |

## New element banner

_Heading of the new-element popup_

| Key | English | Placeholders |
| --- | --- | --- |
| `tutnew` | New! | - |

## End of level

_Win / fail card_

| Key | English | Placeholders |
| --- | --- | --- |
| `won` | Level Complete! | - |
| `allw` | All levels complete! | - |
| `fail` | Level Failed | - |
| `c1` | Complete the level | - |
| `c2` | No aborted pulls | - |
| `c3r` | Time {ab} s | ab |
| `earn` | +{n} coins | n |
| `wbonus` | World bonus +{n}! | n |
| `f_wrong` | A ball entered the wrong container. | - |
| `f_red` | A red ball entered the container. | - |
| `f_lost` | A ball fell off the board. | - |
| `f_trap` | You pulled the pin holding the red balls. | - |

## Ads

_Rewarded ad on the end-of-level screen_

| Key | English | Placeholders |
| --- | --- | --- |
| `ad_watch` | Watch an ad · double the coins | - |
| `ad_unavailable` | No ad available right now | - |
| `ad_thanks` | Thanks! Coins doubled | - |

## Pause

_Pause screen_

| Key | English | Placeholders |
| --- | --- | --- |
| `paused` | Paused | - |

## Screen reader

_aria-label of icon-only buttons - never shown on screen_

| Key | English | Placeholders |
| --- | --- | --- |
| `a_hint` | Hint | - |
| `a_time` | Add {n} seconds | n |
| `a_skip` | Skip level | - |
| `a_pause` | Pause | - |
| `a_restart` | Restart level | - |
| `a_lang` | Language | - |
| `a_close` | Close | - |

## Errors

_Only if the game fails to start_

| Key | English | Placeholders |
| --- | --- | --- |
| `err_start` | Failed to start the game. | - |
