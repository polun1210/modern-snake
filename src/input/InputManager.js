import { Direction } from '../core/constants.js';

const KEY_TO_DIR = Object.freeze({
  ArrowUp: Direction.UP,
  KeyW: Direction.UP,
  ArrowDown: Direction.DOWN,
  KeyS: Direction.DOWN,
  ArrowLeft: Direction.LEFT,
  KeyA: Direction.LEFT,
  ArrowRight: Direction.RIGHT,
  KeyD: Direction.RIGHT,
});

const SWIPE_THRESHOLD = 22; // px of travel before a swipe counts
const SWIPE_MAX_TIME = 600; // ms — longer gestures are treated as taps, not swipes

/**
 * Translates raw platform input (keyboard + touch swipe) into normalized
 * game actions: direction changes and pause/confirm presses.
 * Fully decoupled from the game loop — no race conditions possible.
 */
export class InputManager {
  constructor({ onDirection = () => {}, onPause = () => {}, onConfirm = () => {} } = {}) {
    this.onDirection = onDirection;
    this.onPause = onPause;
    this.onConfirm = onConfirm;

    this._keyHandler = (e) => this._handleKey(e);
    this._touchStart = null;
    this._touchStartHandler = (e) => this._handleTouchStart(e);
    this._touchEndHandler = (e) => this._handleTouchEnd(e);
    this._unbind = null;
  }

  attach() {
    window.addEventListener('keydown', this._keyHandler, { passive: false });
    window.addEventListener('touchstart', this._touchStartHandler, { passive: true });
    window.addEventListener('touchend', this._touchEndHandler, { passive: true });
    this._unbind = () => {
      window.removeEventListener('keydown', this._keyHandler);
      window.removeEventListener('touchstart', this._touchStartHandler);
      window.removeEventListener('touchend', this._touchEndHandler);
    };
  }

  detach() {
    if (this._unbind) this._unbind();
    this._unbind = null;
  }

  _handleKey(e) {
    const code = e.code;
    const dir = KEY_TO_DIR[code];
    if (dir) {
      e.preventDefault();
      this.onDirection(dir);
      return;
    }
    if (code === 'Space') {
      e.preventDefault();
      this.onPause();
      return;
    }
    if (code === 'Enter') {
      this.onConfirm();
    }
  }

  _handleTouchStart(e) {
    if (e.touches.length !== 1) {
      this._touchStart = null;
      return;
    }
    if (e.target && e.target.closest && e.target.closest('button')) return;
    const t = e.touches[0];
    this._touchStart = { x: t.clientX, y: t.clientY, time: performance.now() };
  }

  _handleTouchEnd(e) {
    if (!this._touchStart) return;
    const start = this._touchStart;
    this._touchStart = null;
    const changed = e.changedTouches[0];
    if (!changed) return;

    const dx = changed.clientX - start.x;
    const dy = changed.clientY - start.y;
    const dt = performance.now() - start.time;
    if (dt > SWIPE_MAX_TIME) return;

    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < SWIPE_THRESHOLD) return;

    if (absX > absY) {
      this.onDirection(dx > 0 ? Direction.RIGHT : Direction.LEFT);
    } else {
      this.onDirection(dy > 0 ? Direction.DOWN : Direction.UP);
    }
  }
}
