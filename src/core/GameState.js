/** Pure finite-state machine for the game's top-level screens. */

export const GamePhase = Object.freeze({
  MENU: 'menu',
  READY: 'ready',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'gameover',
});

/** Valid transitions between phases. Anything else is ignored. */
export const TRANSITIONS = Object.freeze({
  [GamePhase.MENU]: new Set([GamePhase.READY]),
  [GamePhase.READY]: new Set([GamePhase.PLAYING, GamePhase.GAME_OVER, GamePhase.MENU]),
  [GamePhase.PLAYING]: new Set([GamePhase.PAUSED, GamePhase.GAME_OVER]),
  [GamePhase.PAUSED]: new Set([GamePhase.PLAYING, GamePhase.READY, GamePhase.MENU]),
  [GamePhase.GAME_OVER]: new Set([GamePhase.READY, GamePhase.MENU]),
});

export class GameStateMachine {
  constructor(initial = GamePhase.MENU) {
    this.phase = initial;
  }

  can(phase) {
    return (TRANSITIONS[this.phase] || new Set()).has(phase);
  }

  /** Attempt a transition. Returns `true` if accepted. */
  transition(phase) {
    if (!this.can(phase)) return false;
    this.phase = phase;
    return true;
  }

  reset(phase = GamePhase.MENU) {
    this.phase = phase;
  }
}
