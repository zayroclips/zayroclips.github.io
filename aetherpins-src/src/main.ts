import './styles/fonts.css';
import { PhysicsWorld } from './physics/PhysicsWorld';
import { Game } from './core/Game';
import { LEVELS, WORLDS } from './levels/LevelGenerator';
import { SceneManager } from './rendering/SceneManager';
import { InputManager } from './input/InputManager';
import { StandalonePlatform } from './platform/PlatformAdapter';
import { CrazyGamesPlatform, hasSDK } from './platform/CrazyGamesPlatform';
import { cloudLoad, cloudSave } from './platform/CloudSave';
import { Sound } from './utils/Sound';
import { loadSave, writeSave } from './utils/Storage';
import { t, setLang, applyStatic, dirOf, langInfo, TIME_BONUS, initialLang } from './utils/i18n';
import { openLangPicker } from './utils/langPicker';
 
declare const __QA__: boolean; // from vite define: true on the site, false in the CrazyGames package

type Scr = 'tut' | 'menu' | 'worlds' | 'howto' | 'settings' | 'shop' | 'game' | 'pause' | 'end';
/** Economy: cumulative reward per level by stars (paid as the difference on improvement), world-clear bonus, helper prices. */
const REW = [0, 10, 20, 35], WB = 100, PRICE = { hint: 30, time: 25, skip: 120 }, ITEMS = ['hint', 'time', 'skip'] as const;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
/** Inline SVG icons: the game must not depend on an emoji font being installed on the player's device. */
const sv = (d: string, extra = '') => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" ${extra}>${d}</svg>`;
const E: Record<string, string> = {
  '\u{1F4A1}': sv('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/>'), // bulb
  '\u{23F1}': sv('<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>'), // clock
  '\u{23ED}': sv('<path d="M6 5l9 7-9 7z"/><path d="M18 5v14"/>'), // skip
  '\u{1F310}': sv('<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.6 2.6 2.6 13.4 0 16M12 4c-2.6 2.6-2.6 13.4 0 16"/>'), // globe
  '\u{1FA99}': sv('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>'), // coin
  '\u{1F512}': sv('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'), // lock
  '\u{1F4A8}': sv('<path d="M3 9h11a3 3 0 1 0-3-3"/><path d="M3 15h8a2.5 2.5 0 1 1-2.5 2.5"/>'), // wind
  '\u{1F9F1}': sv('<rect x="4" y="6" width="16" height="12" rx="1"/><path d="M4 12h16M12 6v6"/>'), // brick
  '\u{1F9F2}': sv('<path d="M7 4v8a5 5 0 0 0 10 0V4"/><path d="M7 9h3M14 9h3"/>'), // magnet
  '\u{1F6AA}': sv('<rect x="6" y="3" width="12" height="18" rx="1"/><circle cx="15" cy="12" r="1"/>'), // door
  '\u{1F3A8}': sv('<circle cx="12" cy="12" r="8"/><circle cx="9.5" cy="10" r="1"/><circle cx="14.5" cy="10" r="1"/><circle cx="12" cy="15" r="1"/>'), // palette
  '\u{1F7E0}': sv('<circle cx="12" cy="12" r="7"/><path d="M12 5v7"/>'), // bounce pad
  '\u{1F3AF}': sv('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>'), // target
  '\u{1F4CC}': sv('<path d="M12 3v9M8 12h8l-2 4h-4z"/><path d="M12 16v5"/>'), // pin
  '\u{26A0}': sv('<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>'), // warning
  '\u{2714}': sv('<path d="M4 12l5 5L20 6"/>'), // check
  '\u{2718}': sv('<path d="M6 6l12 12M18 6L6 18"/>'), // cross
};
const EMO = /[\u{1F300}-\u{1FAFF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}]\uFE0F?/gu;
const ic = (s: string) => s.replace(/\uFE0F/g, '').replace(EMO, (m) => E[m] ?? m);
/** Same as ic(), but marks the words after the icon so a narrow screen can hide them and keep the icon. */
const lab = (s: string) => { const h = ic(s); const i = h.indexOf('</svg>'); return i < 0 ? `<span class="lbl">${h}</span>` : h.slice(0, i + 6) + `<span class="lbl">${h.slice(i + 6)}</span>`; };

const ltr = (s: string | number) => `<bdi dir="ltr">${s}</bdi>`; // keeps digits/slashes/Latin in order inside RTL text
/* Language is applied before anything else so an Arabic player never sees an LTR flash.
   A language the player picked before wins; on a first run the browser's language decides. */
const S = loadSave();
S.lang = setLang(initialLang());
(async () => {
  await PhysicsWorld.init();
  const cg = hasSDK() ? new CrazyGamesPlatform() : null;
  let adBusy = false;
  const platform = cg ?? new StandalonePlatform();
  (platform as unknown as { loadingStart?: () => void }).loadingStart?.();
  await platform.init();
  const sound = new Sound(); sound.enabled = S.sound;
  cg?.onMuteChange((m: boolean) => { sound.enabled = !m && S.sound; }); cg?.applyMute();
  /* Cloud save: adopt it only when this device has no local progress yet, so a stale cloud copy
     can never wipe newer local progress. Same JSON schema, no migration needed. */
  if (cg) {
    try {
      const local = localStorage.getItem('aetherpins3d.v2');
      const cloud = cloudLoad();
      if (!local && cloud) {
        const p = JSON.parse(cloud) as Record<string, unknown>;
        Object.assign(S, p);
        if (!Array.isArray(S.stars) || S.stars.length !== 100) S.stars = Array(100).fill(0);
        if (!Array.isArray(S.seen)) S.seen = [];
        writeSave(S); cloudSave(JSON.stringify(S));
      } else if (local) cloudSave(local);
    } catch { /* cloud unavailable: keep playing on local */ }
  }
  /** Mute the game while an ad is on screen; restore the player's own setting afterwards. */
  const adMute = (on: boolean) => { sound.enabled = on ? false : (S.sound && !(cg?.isMuted() ?? false)); };
  /** Midgame ad before a level transition. Runs `then` exactly once, whatever the ad does. */
  const midAd = (then: () => void) => {
    if (!cg || adBusy) { then(); return; }
    let ran = false; const go = () => { if (ran) return; ran = true; then(); };
    adBusy = true; adMute(true);
    const ok = cg.requestAd('midgame', { done: () => { adBusy = false; adMute(false); go(); } });
    if (!ok) { adBusy = false; adMute(false); go(); }
  };
  console.log('build a13');
  const game = new Game(LEVELS[0]);
  const view = new SceneManager($('game') as HTMLCanvasElement, game); view.setQuality(S.hq);
  let hintOpen = false; let pending: string[] = []; let scr: Scr = 'menu', from: Scr = 'menu', cur = 0, armed = false, wtab = 0, hintUsed = false, endD: any = null;
  /* QA: `?qa=1` يفتح كل المستويات، و`?level=34` يبدأ المستوى ده على طول (١..١٠٠).
     القيمة جاية من البناء (`__QA__`): فى حزمة كريزى جيم بتتولد `false`، فالكود والباراميتر
     بيتشالوا من الباندل نفسه وقت البناء — مش باتش بعد البناء. */
  const QA = __QA__;
  const qaLevel = (() => {
    if (!QA) return -1;
    const v = Number(new URLSearchParams(location.search).get('level'));
    return Number.isInteger(v) && v >= 1 && v <= LEVELS.length ? v - 1 : -1;
  })();
  const save = () => { writeSave(S); cloudSave(JSON.stringify(S)); }, unlocked = (i: number) => QA || i === 0 || S.stars[i - 1] > 0;
  const hud = () => {
    const g = game.level.goal;
    $('level').textContent = t('level', { n: game.level.id }); $('moves').textContent = String(game.moves); $('blue').textContent = `${game.collectedBlue}/${game.level.requiredBlue}`;
    $('goldst').style.display = g?.gold ? '' : 'none'; $('gold').textContent = `${game.collected.gold ?? 0}/${g?.gold ?? 0}`;
    $('coins').innerHTML = ic(`🪙 ${ltr(S.coins)}`); $('time').textContent = `${Math.floor(game.elapsed)}/${game.timeLimit}`;
    for (const k of ITEMS) $('b-' + k).innerHTML = lab(t('h_' + k, { n: TIME_BONUS })) + ' ' + ltr('×' + S.inv[k]);
  };
  const note = () => {
    const hn = document.getElementById('hint');
    const L = game.level, g = L.goal; if (!g) { $('hint').innerHTML = ''; return; }
    const HEAD = ic((g.gold ? t('note2', { b: g.blue, g: g.gold }) : t('note', { b: g.blue })) + (g.red ? t('noteR', { r: g.red }) : '') + '<br>' + (L.mech ?? []).map((k) => k === 'door' && !L.pins.some((p) => p.door?.link) ? t('mn_door_timed') : t('mn_' + k)).join(' · ') + '<br>' + t('noteP', { n: ltr(L.par ?? 0) }) + `<br><small>${t('noteS', { n: ltr(game.timeLimit) })}</small>`);
    const MINI = ic((g.gold ? t('note2', { b: g.blue, g: g.gold }) : t('note', { b: g.blue })) + (g.red ? t('noteR', { r: g.red }) : '') + '<br>' + (L.mech ?? []).map((k) => k === 'door' && !L.pins.some((p) => p.door?.link) ? t('mn_door_timed') : t('mn_' + k)).join(' · '));
    /* نسخة واحدة بس فى الـDOM، والاختيار هنا فى الـJS: ما ينفعش CSS يخفى نسخة
       وتطلع التانية مرسومة فوقها لو الـCSS وصل ناقص (ده اللى حصل على a8). */
    $('hint').innerHTML = '<div class="hintIn">' + (hintOpen ? HEAD : MINI) + '</div>';
    if (hn) hn.classList.toggle('exp', hintOpen);
    const wi = document.querySelector('#hint .hintIn') as HTMLElement | null;
    /* سطرين بالظبط: maxHeight = 2 × line-height من غير تقريب — التقريب لتحت كان بيسيب جزء من السطر التالت */
    if (wi) {
      /* سطرين + حشو/حدود العنصر + ٢px، وبرّه لتحت: الكلم بالظبط 2×line-height كان بيقطع
         نهاية السطر التانى (الخطوط العربية نازلة تحت خط الأساس). */
      const cs2 = getComputedStyle(wi);
      const extra = (parseFloat(cs2.paddingTop) || 0) + (parseFloat(cs2.paddingBottom) || 0) + (parseFloat(cs2.borderTopWidth) || 0) + (parseFloat(cs2.borderBottomWidth) || 0);
      const lh = parseFloat(cs2.lineHeight) || 19;
      wi.style.maxHeight = hintOpen ? '' : Math.ceil(2 * lh + extra + 2) + 'px';
    }
  };
  const renderWorlds = () => {
    $('tabs').innerHTML = [0, 1, 2].map((w) => `<button class="${w === wtab ? '' : 'alt'}" data-act="tab" data-i="${w}">${t('w' + w).split('·')[0]}</button>`).join('');
    const [a, b] = WORLDS[wtab]; let st = 0, h = '';
    for (let i = a; i < b; i++) { const s = S.stars[i], u = unlocked(i); st += s; h += `<button class="lv" data-act="lv" data-i="${i}" ${u ? '' : 'disabled'}><b>${i + 1}</b><small>${u ? '★'.repeat(s) + '☆'.repeat(3 - s) : '🔒'}</small></button>`; }
    $('grid').innerHTML = h; $('wsum').innerHTML = `${t('w' + wtab)} · ★ ${ltr(`${st}/${(b - a) * 3}`)}`;
  };
  const renderShop = () => {
    $('shopcoins').innerHTML = ic(`🪙 ${t('coins')}: ${ltr(S.coins)}`);
    $('shoplist').innerHTML = ic(ITEMS.map((k) => `<div class="item"><div><b>${t('h_' + k, { n: TIME_BONUS })}</b> <small>${ltr('×' + S.inv[k])}</small><br><small>${t('d_' + k, { n: TIME_BONUS })}</small></div><button data-act="buy" data-i="${k}" ${S.coins < PRICE[k] ? 'disabled' : ''}>${t('buy')} 🪙${ltr(PRICE[k])}</button></div>`).join(''));
  };
  const renderEnd = () => {
    const d = endD; if (!d) return;
    $('end-title').textContent = d.won ? t(cur >= 99 ? 'allw' : 'won') : t('fail');
    $('stars').innerHTML = d.won ? [1, 2, 3].map((n) => `<span class="${n <= d.stars ? '' : 'off'}">★</span>`).join('') : '';
    $('end-msg').innerHTML = ic(d.won ? `✔ ${t('c1')}<br>${d.c2 ? '✔' : '✘'} ${t('c2')}<br>${d.c3 ? '✔' : '✘'} ${t('c3r', { ab: ltr(`${Math.floor(d.time)}/${d.limit}`) })}<br><b>${d.pay ? t('earn', { n: ltr(d.pay) }) : ''}</b>${d.wb ? '<br>' + t('wbonus', { n: ltr(WB) }) : ''}` : t('f_' + d.reason));
    const b2 = $('b-ad2x') as HTMLButtonElement | null;
    if (b2) { const on = !!cg && d.won && d.pay > 0; b2.hidden = !on; b2.textContent = on ? t('ad_watch') : ''; }
  };
  /* فتح/قفل صندوق التعليمات. الصفحة بتنادى الدالة دى بس — مفيش توجل على الكلاس من برّه. */
  (window as unknown as { AetherHint: { toggle: () => void } }).AetherHint = { toggle: () => { hintOpen = !hintOpen; note(); } };
  const ICON: Record<string, string> = { trap: '⚠️', ordered: '🔒', wind: '💨', fragile: '🧱', magnet: '🧲', door: '🚪', sort: '🎨', bounce: '🟠' };
  const blk = (k: string) => `<div class="tutb"><b>${ICON[k]} ${t('tt_' + k)}</b><p>${t('td_' + k)}</p></div>`;
  const renderTut = () => { $('tut-body').innerHTML = ic(pending.map(blk).join('')); $('mechs').innerHTML = ic(`<h3>${t('mechh')}</h3>` + Object.keys(ICON).map(blk).join('')); };
  const renderAll = () => {
    $('play').textContent = t(S.stars[0] > 0 ? 'cont' : 'play'); $('coins-m').innerHTML = ic(`🪙 ${ltr(S.coins)}`);
    /* the language key always shows the language you are in, in that language's own script */
    $('langbtn').innerHTML = ic('🌐 ') + `<span lang="${S.lang}" dir="${dirOf(S.lang)}">${langInfo(S.lang).native}</span>`;
    document.title = 'AETHERPINS 3D — ' + t('tag');
    $('set-sound').textContent = t('sound', { v: t(S.sound ? 'on' : 'off') }); $('set-hq').textContent = t('gfx', { v: t(S.hq ? 'hi' : 'lo') }); $('set-reset').textContent = t(armed ? 'sure' : 'reset');
    renderWorlds(); renderShop(); renderEnd(); renderTut(); hud(); note();
  };
  const show = (s: Scr) => {
    scr = s; if (s !== 'settings') armed = false;
    for (const id of ['tut', 'menu', 'worlds', 'howto', 'settings', 'shop', 'pause', 'end']) $('scr-' + id).classList.toggle('show', id === s);
    document.body.classList.toggle('in-game', s === 'game' || s === 'pause' || s === 'end');
    if (s === 'game') platform.gameplayStart(); else platform.gameplayStop();
    if (s === 'menu') (platform as unknown as { loadingEnd?: () => void }).loadingEnd?.();
    renderAll();
  };
  const open = (s: Scr) => { from = scr; show(s); };
  const start = (i: number) => { cur = i; hintUsed = false; hintOpen = false; game.load(LEVELS[i]); $('hint').classList.remove('hide');
    const L = LEVELS[i]; pending = QA ? [] : [...(L.mech ?? []).filter((k) => k !== 'gate'), ...(L.goal?.red ? ['trap'] : [])].filter((k) => !S.seen.includes(k)); // one-time explainer for each new element
    show(pending.length ? 'tut' : 'game'); };
  const A: Record<string, (el: HTMLElement) => void> = {
    play: () => { const i = S.stars.findIndex((s) => s === 0); start(i < 0 ? 99 : i); },
    tutok: () => { S.seen.push(...pending); pending = []; save(); show('game'); },
    worlds: () => open('worlds'), shop: () => open('shop'), howto: () => open('howto'), settings: () => open('settings'),
    back: () => show(from), menu: () => show('menu'), pause: () => show('pause'), resume: () => show('game'),
    restart: () => midAd(() => start(cur)), replay: () => midAd(() => start(cur)), next: () => midAd(() => start(Math.min(cur + 1, 99))),
    lv: (el) => start(Number(el.dataset.i)), tab: (el) => { wtab = Number(el.dataset.i); renderWorlds(); },
    lang: () => {
      if (scr === 'game') show('pause'); // never switch language while a level is running
      openLangPicker({ onPick: (l) => { S.lang = l; applyStatic(); save(); renderAll(); } });
    },
    sound: () => { S.sound = sound.enabled = !S.sound; save(); renderAll(); },
    hq: () => { S.hq = !S.hq; view.setQuality(S.hq); save(); renderAll(); },
    reset: () => { if (armed) { Object.assign(S, loadSaveDefaults()); save(); armed = false; } else armed = true; renderAll(); },
    buy: (el) => { const k = el.dataset.i as (typeof ITEMS)[number]; if (S.coins >= PRICE[k]) { S.coins -= PRICE[k]; S.inv[k]++; save(); renderAll(); } },
    hint: () => { if (scr !== 'game' || S.inv.hint < 1 || game.state !== 'playing') return; const id = game.nextHint(); if (!id) return; S.inv.hint--; hintUsed = true; view.hintPin = id; save(); hud(); },
    time: () => { if (scr !== 'game' || S.inv.time < 1) return; S.inv.time--; game.bonusTime += TIME_BONUS; save(); note(); hud(); },
    adx2: () => {
      if (!cg || adBusy || !endD?.won || !(endD.pay > 0)) return;
      adBusy = true; adMute(true);
      const pay = endD.pay;
      cg.requestAd('rewarded', {
        rewarded: () => { S.coins += pay; save(); },
        done: () => { adBusy = false; adMute(false); renderAll(); },
      });
    },
    skip: () => { if (scr !== 'game' || S.inv.skip < 1 || cur >= 99) return; S.inv.skip--; S.stars[cur] = Math.max(S.stars[cur], 1); save(); start(cur + 1); },
  };
  const loadSaveDefaults = () => { const keep = { lang: S.lang, sound: S.sound, hq: S.hq }; localStorage.removeItem('aetherpins3d.v2'); return { ...loadSave(), ...keep }; };
  document.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null;
    if (el && !(el as HTMLButtonElement).disabled && !adBusy) { sound.unlock(); sound.play(440, 0.06); A[el.dataset.act!]?.(el); }
  });
  const input = new InputManager($('game'), view.cam.camera, () => view.pinHits, {
    pick: (id) => { if (scr !== 'game' || adBusy) return false; sound.unlock(); $('hint').classList.add('hide'); return game.beginPull(id); },
    drag: (id, d) => game.dragPin(id, d), release: (id) => game.releasePin(id),
    dir: (id) => { const p = game.pinSys.get(id); return p ? [p.def.dx, p.def.dy] : null; },
  });
  game.bus.on('reset', () => { view.hintPin = null; hud(); });
  game.bus.on('pinRemoved', (p) => { sound.play(520, 0.15, 'triangle'); if (view.hintPin === p.def.id) view.hintPin = null; hud(); });
  game.bus.on('collected', (e) => { sound.play(e.ball.color === 'red' ? 160 : 700, 0.18); hud(); });
  game.bus.on('state', (s) => {
    if (s === 'playing') return;
    input.cancel(); sound.play(s === 'won' ? 880 : 140, 0.4, s === 'won' ? 'sine' : 'sawtooth');
    const won = s === 'won', c2 = game.clean, c3 = c2 && game.elapsed <= game.timeLimit; let pay = 0, wb = false, stars = 0;
    if (won) {
      stars = hintUsed ? Math.min(game.stars, 2) : game.stars; const prev = S.stars[cur];
      if (stars > prev) { pay = REW[stars] - REW[prev]; S.stars[cur] = stars; S.coins += pay; }
      const w = cur < 33 ? 0 : cur < 66 ? 1 : 2;
      if (!S.wb[w] && S.stars.slice(WORLDS[w][0], WORLDS[w][1]).every((x) => x > 0)) { S.wb[w] = true; S.coins += WB; wb = true; }
      save();
    }
    endD = { won, stars, c2, c3, pay, wb, time: game.elapsed, limit: game.timeLimit, reason: game.failReason };
    $('next').textContent = t('next'); // also set here, not only by data-k: a merge must not be able to leave it in English
    $('next').style.display = won && cur < 99 ? '' : 'none';
    setTimeout(() => { if (scr === 'game') show('end'); }, won ? 700 : 500);
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (scr === 'game') show('pause'); else if (scr === 'pause') show('game'); } });
  document.addEventListener('visibilitychange', () => { input.cancel(); if (document.hidden && scr === 'game') show('pause'); });
  (window as any).__aether = { game, view };
  applyStatic(); if (qaLevel >= 0) start(qaLevel); else show('menu');
  let last = performance.now();
  const loop = (now: number) => {
    /* الإطار الأول ممكن يوصّل زمن أقدم من `last` (الطابع بيبقى بداية الفريم) فيطلع dt سالب:
       العدّاد كان بيقف على ‑1 والفيزيا تاخد خطوة لورا. صفر هو الأرضية. */
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.1)); last = now;
    if (scr === 'game' || scr === 'end') game.tick(dt);
    if (scr === 'game') $('time').textContent = `${Math.floor(game.elapsed)}/${game.timeLimit}`;
    view.render(dt); requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})().catch((e) => { console.error(e); document.body.insertAdjacentHTML('beforeend', `<p style="color:#fff;position:fixed;top:50%;left:0;right:0;text-align:center;z-index:20">${t('err_start')}</p>`); });
 
