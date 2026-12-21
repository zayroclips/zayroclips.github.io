/** CrazyGames SDK adapter (HTML5 v2). Wraps window.CrazyGames.SDK when the game runs on CrazyGames;
    every call is a no-op when the SDK is absent, so the standalone build is unchanged.
    Requirements covered here: gameplayStart/Stop, loadingStart/End, muteAudio setting.
    Ads and the data module live in their own phase. */

export type AdType = 'rewarded' | 'midgame';
export interface AdCallbacks { started?: () => void; rewarded?: () => void; done?: (ok: boolean) => void }
export interface SDKLike {
  init?: () => Promise<void>;
  game?: {
    gameplayStart?: () => void; gameplayStop?: () => void;
    loadingStart?: () => void; loadingEnd?: () => void;
    settings?: { muteAudio?: boolean };
    addSettingsChangeListener?: (fn: (s: { muteAudio?: boolean }) => void) => void;
  };
  ad?: { requestAd?: (type: AdType, cbs: { adStarted: () => void; adFinished: () => void; adError: () => void }) => void };
}

export const sdk = (): SDKLike | null => (globalThis as unknown as { CrazyGames?: { SDK?: SDKLike } }).CrazyGames?.SDK ?? null;
export const hasSDK = () => !!sdk();

export class CrazyGamesPlatform {
  private muted = false; private onMute: ((m: boolean) => void) | null = null;
  onMuteChange(fn: (m: boolean) => void) { this.onMute = fn; }
  isMuted() { return this.muted; }
  private pending: boolean | null = null;
  /** Re-apply the last known SDK mute setting (called once the game's audio object exists). */
  applyMute() { if (this.pending !== null) { this.muted = this.pending; this.onMute?.(this.muted); } }
  async init() {
    const s = sdk(); if (!s) return;
    try { await s.init?.(); } catch { /* init must never block the game */ }
    const apply = (m: boolean) => { this.pending = m; this.muted = m; try { this.onMute?.(m); } catch { /* listener not ready yet */ } };
    try {
      s.game?.addSettingsChangeListener?.((st) => apply(!!st?.muteAudio));
      apply(!!s.game?.settings?.muteAudio);
    } catch { /* settings unavailable */ }
  }
  /** True while an ad is on screen: the game must block input and mute itself. */
  inAd = false;
  /** Request a video ad. Returns false when no SDK/ad module is available (caller must not show a reward).
      All three callbacks are always passed, as CrazyGames requires. */
  requestAd(type: AdType, cb: AdCallbacks): boolean {
    const a = sdk()?.ad;
    if (!a?.requestAd) { cb.done?.(false); return false; }
    if (this.inAd) { cb.done?.(false); return false; }
    this.inAd = true;
    const end = (ok: boolean) => { this.inAd = false; cb.done?.(ok); };
    try {
      a.requestAd(type, {
        adStarted: () => { try { cb.started?.(); } catch { /* ignore */ } },
        adFinished: () => { if (type === 'rewarded') { try { cb.rewarded?.(); } catch { /* ignore */ } } end(true); },
        adError: () => { end(false); },
      });
      return true;
    } catch { end(false); return false; }
  }
  private inGame = false;
  gameplayStart() { if (this.inGame) return; this.inGame = true; try { sdk()?.game?.gameplayStart?.(); } catch { /* ignore */ } }
  gameplayStop() { if (!this.inGame) return; this.inGame = false; try { sdk()?.game?.gameplayStop?.(); } catch { /* ignore */ } }
  loadingStart() { try { sdk()?.game?.loadingStart?.(); } catch { /* ignore */ } }
  private loaded = false;
  loadingEnd() { if (this.loaded) return; this.loaded = true; try { sdk()?.game?.loadingEnd?.(); } catch { /* ignore */ } }
}
