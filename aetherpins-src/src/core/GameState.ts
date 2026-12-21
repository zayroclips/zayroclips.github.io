export type GameState = 'playing' | 'won' | 'failed';
const T: Record<GameState, GameState[]> = { playing: ['won', 'failed'], won: ['playing'], failed: ['playing'] };
export const canTransition = (a: GameState, b: GameState) => T[a].includes(b);
 
