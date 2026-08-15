/** Shared, framework-free constants for the core game rules. */

export const BOARD_COLS = 21;
export const BOARD_ROWS = 21;

export const Direction = Object.freeze({
  UP: 'up',
  DOWN: 'down',
  LEFT: 'left',
  RIGHT: 'right',
});

export const DELTAS = Object.freeze({
  [Direction.UP]: { x: 0, y: -1 },
  [Direction.DOWN]: { x: 0, y: 1 },
  [Direction.LEFT]: { x: -1, y: 0 },
  [Direction.RIGHT]: { x: 1, y: 0 },
});

/** Opposite directions may never be applied while the snake is moving. */
export const OPPOSITE = Object.freeze({
  [Direction.UP]: Direction.DOWN,
  [Direction.DOWN]: Direction.UP,
  [Direction.LEFT]: Direction.RIGHT,
  [Direction.RIGHT]: Direction.LEFT,
});

export const START_LENGTH = 4;
export const START_DIRECTION = Direction.RIGHT;

/** Movement interval (ms) per tick. Lower = faster. */
export const BASE_INTERVAL = 165;
export const MIN_INTERVAL = 78;
export const SPEED_STEP = 5;
