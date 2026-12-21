import { LANGS, STR_KEYS, getLang, langInfo, readyCount, setLang, t, type Lang } from './i18n';

/**
 * The language menu: one key on the main screen and one in the HUD, both open this list.
 * Every language is reachable from every other in one tap - no page reload, no two-way toggle.
 * The native name of each language is rendered in its own script and direction, so the list is
 * readable whatever the current UI language is.
 */
let root: HTMLDivElement | null = null;
let opener: HTMLElement | null = null;
let onPick: (l: Lang) => void = () => {};
let onClose: (() => void) | null = null;

const total = STR_KEYS.length;

const build = () => {
  const el = document.createElement('div');
  el.id = 'langpick';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'lp-title');

  const card = document.createElement('div');
  card.className = 'lp-card';

  const head = document.createElement('div');
  head.className = 'lp-head';
  const h = document.createElement('h2');
  h.id = 'lp-title';
  head.appendChild(h);
  const x = document.createElement('button');
  x.type = 'button';
  x.className = 'lp-x';
  x.dataset.lpClose = '1';
  x.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  head.appendChild(x);
  card.appendChild(head);

  const list = document.createElement('div');
  list.className = 'lp-list';
  list.setAttribute('role', 'group');
  for (const l of LANGS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lp-item';
    b.dataset.lpLang = l.code;
    b.setAttribute('aria-pressed', 'false');
    const code = document.createElement('span');
    code.className = 'lp-code';
    code.textContent = l.code.toUpperCase();
    const nat = document.createElement('span');
    nat.className = 'lp-nat';
    nat.lang = l.code;
    nat.dir = l.dir;
    nat.textContent = l.native;
    const sub = document.createElement('span');
    sub.className = 'lp-sub';
    sub.lang = 'en';
    sub.dir = 'ltr';
    sub.textContent = l.name;
    const badge = document.createElement('span');
    badge.className = 'lp-badge';
    b.append(code, nat, sub, badge);
    list.appendChild(b);
  }
  card.appendChild(list);
  el.appendChild(card);
  el.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target === el || target.closest('[data-lp-close]')) return close();
    const item = target.closest<HTMLButtonElement>('[data-lp-lang]');
    if (item) choose(item.dataset.lpLang as Lang);
  });
  document.body.appendChild(el);
  root = el;
};

const paint = () => {
  if (!root) return;
  const cur = getLang();
  root.querySelector<HTMLElement>('#lp-title')!.textContent = t('a_lang');
  root.querySelector<HTMLElement>('[data-lp-close]')!.setAttribute('aria-label', t('a_close'));
  root.querySelectorAll<HTMLButtonElement>('[data-lp-lang]').forEach((b) => {
    const code = b.dataset.lpLang as Lang;
    const on = code === cur;
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('on', on);
    const badge = b.querySelector<HTMLElement>('.lp-badge')!;
    const n = readyCount(code);
    // One tick, on the language you are in - otherwise every finished language shows one and the
    // player cannot tell where they are. The "83/92" progress figure is for us, in dev only.
    const dev = typeof import.meta !== 'undefined' && !!(import.meta as { env?: { DEV?: boolean } }).env?.DEV;
    badge.textContent = on ? '✓' : dev && n !== total ? `${n}/${total}` : '';
    badge.classList.toggle('part', n !== total);
    b.setAttribute('aria-label', `${langInfo(code).native} - ${langInfo(code).name}${n === total ? '' : ` (${n}/${total})`}`);
  });
};

const choose = (l: Lang) => {
  setLang(l);
  onPick(l);
  close();
};

const close = () => {
  if (!root) return;
  root.classList.remove('show');
  document.removeEventListener('keydown', onKey, true);
  if (opener) opener.focus();
  const cb = onClose;
  onClose = null;
  if (cb) cb();
};

const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    close();
    return;
  }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const items = [...(root?.querySelectorAll<HTMLButtonElement>('[data-lp-lang]') ?? [])];
  const i = items.indexOf(document.activeElement as HTMLButtonElement);
  if (i < 0) return;
  e.preventDefault();
  items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus();
};

export const isLangPickerOpen = () => !!root && root.classList.contains('show');

/** Open the menu. `onPick` runs after the language is applied, so the caller can save it. */
export const openLangPicker = (o: { onPick: (l: Lang) => void; onClose?: () => void }) => {
  if (!root) build();
  onPick = o.onPick;
  onClose = o.onClose ?? null;
  opener = document.activeElement as HTMLElement | null;
  paint();
  root!.classList.add('show');
  document.addEventListener('keydown', onKey, true);
  root!.querySelector<HTMLButtonElement>('.lp-item.on')?.focus();
};

export const closeLangPicker = close;
