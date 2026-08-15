/** Collision detection. Pure functions — no state. */

import { BOARD_COLS, BOARD_ROWS } from '../core/constants.js';

export function isWallCollision(pos, cols = BOARD_COLS, rows = BOARD_ROWS) {
  return pos.x < 0 || pos.y < 0 || pos.x >= cols || pos.y >= rows;
}

/**
 * Self collision check.
 * `snake.contains` over the body cells; the tail cell is excluded when the
 * snake is not growing, because that cell vacates on this exact tick.
 */
export function isSelfCollision(nextHead, snake, { growing = false } = {}) {
  return snake.contains(nextHead.x, nextHead.y, { excludeTail: !growing });
}

export function isFoodCollision(head, food) {
  return food != null && head.x === food.x && head.y === food.y;
}
