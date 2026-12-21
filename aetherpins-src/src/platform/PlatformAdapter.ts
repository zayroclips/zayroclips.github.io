import { installAudioGate } from '../audio/AudioGate';

/** Platform abstraction. Phase 01 uses a no-op adapter; no ads or SDK are simulated.
    A CrazyGames implementation (official SDK) is to be added in a later phase. */
export interface PlatformAdapter { init(): Promise<void>; gameplayStart(): void; gameplayStop(): void }
export class StandalonePlatform implements PlatformAdapter {
  async init() { installAudioGate(); } gameplayStart() {} gameplayStop() {}
}
 
