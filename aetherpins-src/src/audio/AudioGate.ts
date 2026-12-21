/**
 * Audio gate — the one place that owns the AudioContext lifecycle for the game.
 *
 * iOS drops the audio session while a phone call (or another app) holds it. When the player
 * comes back, the AudioContext is left suspended and the game stays silent: nothing ever calls
 * resume() again, because the context was created once on the first tap and Sound.unlock() is
 * the only thing that ever unlocks it.
 *
 * So every context the game creates is tracked here, and the player's first touchend back in
 * the game resumes them. `pointerup` covers mouse and pen, `pageshow` and a tab returning to
 * the foreground cover a call taken and ended from the app switcher, where the player may come
 * back without a fresh tap inside the canvas.
 *
 * The CrazyGames SDK can also mute the game from its own UI. That mute outranks the player's
 * in-game Sound setting, so it suspends the contexts instead of touching the setting: the game
 * goes quiet immediately, and unmuting brings back exactly the sound the player chose.
 * The SDK reaches it through `setMuted()`, also published as `window.AetherAudio.setMuted` for
 * glue that holds no adapter instance.
 */
type Ctx = AudioContext;

const contexts = new Set<Ctx>();
let installed = false;
let sdkMuted = false;

const nativeCtor: typeof AudioContext | undefined =
  typeof window === 'undefined'
    ? undefined
    : ((window.AudioContext ?? (window as any).webkitAudioContext) as typeof AudioContext | undefined);

function track(ctx: Ctx): Ctx {
  contexts.add(ctx);
  if (sdkMuted) suspend(ctx);
  return ctx;
}

function suspend(ctx: Ctx): void {
  if (ctx.state === 'closed') {
    contexts.delete(ctx);
    return;
  }
  if (ctx.state === 'running') void ctx.suspend().catch(() => { /* already gone quiet */ });
}

function resume(ctx: Ctx): void {
  if (ctx.state === 'closed') {
    contexts.delete(ctx);
    return;
  }
  /* iOS also reports 'interrupted' after a call, so anything that is not running is resumed. */
  if (ctx.state !== 'running') void ctx.resume().catch(() => { /* refused; the next tap retries */ });
}

/** Resume every context the game owns. Safe to call at any time; does nothing while the SDK has the game muted. */
export function resumeAudio(): void {
  if (sdkMuted) return;
  for (const ctx of [...contexts]) resume(ctx);
}

/**
 * The SDK mute switch. True silences the game whatever the player's Sound setting is; false
 * hands the sound back to that setting (a context resumed here still plays nothing while the
 * player has sound off, because Sound.play() checks the setting before every note).
 */
export function setMuted(muted: boolean): void {
  sdkMuted = !!muted;
  for (const ctx of [...contexts]) (sdkMuted ? suspend : resume)(ctx);
}

export function isMuted(): boolean {
  return sdkMuted;
}

export function installAudioGate(): void {
  if (installed || typeof window === 'undefined' || typeof document === 'undefined') return;
  installed = true;

  /* Track every context the game creates, including the one Sound.unlock() makes. */
  if (nativeCtor) {
    const Tracked = function (this: unknown, ...args: unknown[]) {
      return track(new (nativeCtor as any)(...args));
    } as unknown as typeof AudioContext;
    /* Keep `instanceof AudioContext` true for anything that checks it. */
    (Tracked as any).prototype = (nativeCtor as any).prototype;
    (window as any).AudioContext = Tracked;
  }

  const onGesture = () => resumeAudio();
  document.addEventListener('touchend', onGesture, { passive: true });
  document.addEventListener('pointerup', onGesture, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) resumeAudio();
  });
  window.addEventListener('pageshow', onGesture);
  window.addEventListener('focus', onGesture);

  /* Hook for SDK glue that has no adapter instance (the CrazyGames SDK callbacks). */
  (window as any).AetherAudio = { setMuted, isMuted, resume: resumeAudio };
}

/* Installed on import, so the platform adapter only has to import this module once. */
installAudioGate();
