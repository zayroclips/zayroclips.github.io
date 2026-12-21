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
 */
type Ctx = AudioContext;

const contexts = new Set<Ctx>();
let installed = false;

const nativeCtor: typeof AudioContext | undefined =
  typeof window === 'undefined'
    ? undefined
    : ((window.AudioContext ?? (window as any).webkitAudioContext) as typeof AudioContext | undefined);

function track(ctx: Ctx): Ctx {
  contexts.add(ctx);
  return ctx;
}

function resume(ctx: Ctx): void {
  if (ctx.state === 'closed') {
    contexts.delete(ctx);
    return;
  }
  /* iOS also reports 'interrupted' after a call, so anything that is not running is resumed. */
  if (ctx.state !== 'running') void ctx.resume().catch(() => { /* refused; the next tap retries */ });
}

/** Resume every context the game owns. Safe to call at any time. */
export function resumeAudio(): void {
  for (const ctx of [...contexts]) resume(ctx);
}

export function installAudioGate(): void {
  if (installed || typeof window === 'undefined' || typeof document === 'undefined') return;
  installed = true;

  /* Track every context the game creates, including the one Sound.unlock() makes. */
  if (nativeCtor) {
    const Tracked = function (this: unknown, ...args: unknown[]) {
      return track(new (nativeCtor as any)(...args));
    } as unknown as typeof AudioContext;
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
}

/* Installed on import, so the platform adapter only has to import this module once. */
installAudioGate();
