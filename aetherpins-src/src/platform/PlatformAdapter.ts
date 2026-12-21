import { installAudioGate, setMuted as setAudioMuted } from '../audio/AudioGate';

/** Platform abstraction. Phase 01 uses a no-op adapter; no ads or SDK are simulated.
    A CrazyGames implementation (official SDK) is to be added in a later phase. */
export interface PlatformAdapter {
  init(): Promise<void>; gameplayStart(): void; gameplayStop(): void;
  /** The SDK mute switch: the platform calls this when CrazyGames mutes or unmutes the game.
      It outranks the player's in-game Sound setting, so an implementation must not change that
      setting — the game goes quiet on top of it and comes back to whatever the player chose. */
  setMuted?(muted: boolean): void;
}
export class StandalonePlatform implements PlatformAdapter {
  async init() { installAudioGate(); } gameplayStart() {} gameplayStop() {}
  setMuted(muted: boolean) { setAudioMuted(muted); }
}
 
