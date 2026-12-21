import { sdk } from './CrazyGamesPlatform';

/** Cloud mirror of the save file through the CrazyGames `data` module.
    Rules that matter:
    - localStorage stays the source of truth for the running session (sync, always works).
    - Cloud writes are debounced (one write per quiet window) so we never hammer the SDK.
    - If the data module is missing or throws, every call is a no-op: the player keeps playing. */
const KEY = 'aetherpins3d.v2';
const DEBOUNCE_MS = 1500;

type DataMod = { getItem?: (k: string) => string | null; setItem?: (k: string, v: string) => void };

const mod = (): DataMod | null => (sdk() as unknown as { data?: DataMod } | null)?.data ?? null;
export const hasCloud = () => !!mod()?.getItem;

/** Read the cloud copy. Returns null when there is nothing usable (no SDK, empty, broken JSON). */
export function cloudLoad(): string | null {
  const m = mod(); if (!m?.getItem) return null;
  try { const v = m.getItem(KEY); return typeof v === 'string' && v.length > 1 ? v : null; } catch { return null; }
}

let timer: number | null = null;
let pending: string | null = null;

function flush() {
  if (timer !== null) { clearTimeout(timer); timer = null; }
  const v = pending; pending = null;
  if (v === null) return;
  const m = mod(); if (!m?.setItem) return;
  try { m.setItem(KEY, v); } catch { /* never block the game on a save */ }
}

/** Queue a cloud write. Safe to call on every save; only the last value in a quiet window is written. */
export function cloudSave(json: string) {
  if (!hasCloud()) return;
  pending = json;
  if (timer !== null) clearTimeout(timer);
  timer = window.setTimeout(flush, DEBOUNCE_MS);
}

/** Force any queued write out now (page hidden / closed). */
export const cloudFlush = flush;
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('pagehide', flush);
}
