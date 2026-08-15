import { Direction, OPPOSITE, START_DIRECTION, START_LENGTH } from '../core/constants.js';

/** Pure snake model. Head is always `positions[0]`. No DOM access. */
export class Snake {
  constructor({ cols, rows, startLength = START_LENGTH, startDirection = START_DIRECTION } = {}) {
    this.cols = cols;
    this.rows = rows;

    const midX = Math.floor(cols / 2);
    const midY = Math.floor(rows / 2);

    // Body trails to the left of the head (snake starts heading RIGHT).
    this._positions = [];
    for (let i = 0; i < startLength; i++) {
      this._positions.push({ x: midX - i, y: midY });
    }
    this._direction = startDirection;
  }

  get positions() {
    return this._positions;
  }

  get head() {
    return this._positions[0];
  }

  get length() {
    return this._positions.length;
  }

  get direction() {
    return this._direction;
  }

  /**
   * Queue a direction change.
   * Returns `false` (and ignores) when the request is the direct opposite
   * of the current heading, which would cause an instant illegal reversal.
   */
  setDirection(dir) {
    if (!(dir in OPPOSITE)) return false;      // not a real direction
    if (dir === this._direction) return false; // no-op
    if (dir === OPPOSITE[this._direction]) return false; // illegal reverse
    this._direction = dir;
    return true;
  }

  /** Position the head will occupy after one step in `dir`. */
  peekNext(dir = this._direction) {
    const head = this.head;
    const delta =
      dir === Direction.UP ? { x: 0, y: -1 } :
      dir === Direction.DOWN ? { x: 0, y: 1 } :
      dir === Direction.LEFT ? { x: -1, y: 0 } :
      dir === Direction.RIGHT ? { x: 1, y: 0 } :
      { x: 0, y: 0 };
    return { x: head.x + delta.x, y: head.y + delta.y };
  }

  /**
   * Advance one step in `dir`, growing if requested.
   * Returns the cell the tail vacated, if any (for rendering).
   */
  move(dir = this._direction, grow = false) {
    const next = this.peekNext(dir);
    this._direction = dir;
    this._positions.unshift(next);
    let tail = null;
    if (!grow) {
      tail = this._positions.pop();
    }
    return tail;
  }

  contains(x, y, { excludeHead = false, excludeTail = false } = {}) {
    const start = excludeHead ? 1 : 0;
    const end = excludeTail ? this._positions.length - 1 : this._positions.length;
    for (let i = start; i < end; i++) {
      const p = this._positions[i];
      if (p.x === x && p.y === y) return true;
    }
    return false;
  }
}
