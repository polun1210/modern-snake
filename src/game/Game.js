import { GamePhase, GameStateMachine } from '../core/GameState.js';
import { OPPOSITE, BOARD_COLS, BOARD_ROWS } from '../core/constants.js';
import { Snake } from './Snake.js';
import { spawnFood } from './Food.js';
import { isFoodCollision, isSelfCollision, isWallCollision } from './Collision.js';
import { intervalForScore } from './Difficulty.js';

const READY_STEP_MS = 800;   // how long each countdown number is shown
const GO_DURATION_MS = 620;  // how long "GO!" is shown
const MAX_BUFFER = 2;        // max queued direction changes (input buffering)

/**
 * Game — the pure, DOM-free core.
 * Owns the state machine, rules, scoring and timing. Emits events the
 * renderer / UI / audio subscribe to. Deterministic under test.
 */
export class Game {
  constructor({ cols = BOARD_COLS, rows = BOARD_ROWS, rng = Math.random, storage } = {}) {
    this.cols = cols;
    this.rows = rows;
    this.rng = rng;
    this.storage = storage;

    this.state = new GameStateMachine();
    this.listeners = new Set();

    this.score = 0;
    this.highScore = storage ? storage.getHighScore() : 0;
    this.newHighScore = false;

    this.snake = null;
    this.food = null;
    this.queue = [];

    this.interval = intervalForScore(0);
    this.timer = 0;

    this.readyStep = 0;
    this.readyTimer = 0;
  }

  /* ---------------- Events ---------------- */

  on(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  emit(type, data = {}) {
    for (const cb of this.listeners) cb(type, { ...data });
  }

  /* ---------------- Snapshot ---------------- */

  get snapshot() {
    return {
      phase: this.state.phase,
      score: this.score,
      highScore: this.highScore,
      newHighScore: this.newHighScore,
      snake: this.snake ? this.snake.positions.map((p) => ({ x: p.x, y: p.y })) : [],
      food: this.food ? { ...this.food } : null,
      interval: this.interval,
      direction: this.snake ? this.snake.direction : null,
    };
  }

  /* ---------------- Public actions ---------------- */

  /** Start (or restart) a session: MENU/GAME_OVER -> READY. */
  startGame() {
    if (!this.state.can(GamePhase.READY)) return false;
    this._resetSession();
    this.state.transition(GamePhase.READY);
    this.readyStep = 0;
    this.readyTimer = 0;
    this.emit('state', { phase: GamePhase.READY });
    this.emit('ready', { value: 3 });
    return true;
  }

  pause() {
    if (this.state.transition(GamePhase.PAUSED)) {
      this.queue.length = 0;
      this.emit('state', { phase: GamePhase.PAUSED });
      return true;
    }
    return false;
  }

  /**
   * PAUSED -> READY -> PLAYING, with a brief "GO" beat (no full 3-2-1) so a
   * player un-pausing mid-turn doesn't die instantly to a queued direction
   * they no longer intend (User Flow #9).
   */
  resume() {
    if (this.state.phase !== GamePhase.PAUSED) return false;
    if (!this.state.transition(GamePhase.READY)) return false;
    this.readyStep = 3; // skip the numeric count, go straight to the GO beat
    this.readyTimer = 0;
    this.emit('state', { phase: GamePhase.READY });
    this.emit('ready', { value: 'GO' });
    return true;
  }

  goToMenu() {
    if (this.state.transition(GamePhase.MENU)) {
      this.queue.length = 0;
      this.emit('state', { phase: GamePhase.MENU });
      return true;
    }
    return false;
  }

  /**
   * Enqueue a direction change. Validated against the last queued (or
   * current) heading to prevent illegal reversal, and buffered so rapid
   * inputs don't get lost or cause invalid turns (E03).
   */
  queueDirection(dir) {
    if (this.state.phase !== GamePhase.PLAYING) return false;
    const last = this.queue.length ? this.queue[this.queue.length - 1] : this.snake.direction;
    if (!dir || dir === last || dir === OPPOSITE[last]) return false;
    if (this.queue.length >= MAX_BUFFER) return false;
    this.queue.push(dir);
    return true;
  }

  /* ---------------- Update ---------------- */

  /** Advance the simulation by `dt` ms. Safe to call every frame. */
  update(dt) {
    if (this.state.phase === GamePhase.READY) {
      this._updateReady(dt);
    } else if (this.state.phase === GamePhase.PLAYING) {
      this._updatePlaying(dt);
    }
  }

  _updateReady(dt) {
    this.readyTimer += dt;
    while (
      this.readyTimer >= READY_STEP_MS &&
      this.readyStep < 3 &&
      this.state.phase === GamePhase.READY
    ) {
      this.readyTimer -= READY_STEP_MS;
      this.readyStep += 1;
      this.emit('ready', { value: this.readyStep === 3 ? 'GO' : 3 - this.readyStep });
    }
    if (this.readyStep === 3 && this.readyTimer >= GO_DURATION_MS) {
      this._beginPlaying();
    }
  }

  _beginPlaying() {
    this.state.transition(GamePhase.PLAYING);
    this.emit('state', { phase: GamePhase.PLAYING });
    this.emit('start', {});
  }

  _updatePlaying(dt) {
    this.timer += dt;
    let guard = 0;
    while (this.timer >= this.interval && this.state.phase === GamePhase.PLAYING) {
      this.timer -= this.interval;
      this._tick();
      if (++guard > 1000) break; // safety: never loop forever even if paused wrongly
    }
  }

  _tick() {
    const dir = this.queue.length ? this.queue.shift() : this.snake.direction;
    const nextHead = this.snake.peekNext(dir);

    if (isWallCollision(nextHead, this.cols, this.rows)) {
      this._gameOver('wall');
      return;
    }

    const growing = isFoodCollision(nextHead, this.food);
    if (isSelfCollision(nextHead, this.snake, { growing })) {
      this._gameOver('self');
      return;
    }

    const tail = this.snake.move(dir, growing);

    if (growing) {
      this.score += 1;
      this.food = spawnFood(this.cols, this.rows, this.snake.positions, this.rng);
      this.interval = intervalForScore(this.score);
      this.emit('eat', { score: this.score, head: nextHead, tail });
    }

    this.emit('tick', this.snapshot);
  }

  _gameOver(reason) {
    this.state.transition(GamePhase.GAME_OVER);
    this.queue.length = 0;
    this.newHighScore = this.storage ? this.storage.saveHighScore(this.score) : false;
    if (this.storage) this.highScore = this.storage.getHighScore();
    this.emit('state', { phase: GamePhase.GAME_OVER });
    this.emit('gameover', {
      score: this.score,
      highScore: this.highScore,
      newHighScore: this.newHighScore,
      reason,
    });
  }

  _resetSession() {
    this.score = 0;
    this.newHighScore = false;
    this.snake = new Snake({ cols: this.cols, rows: this.rows });
    this.queue.length = 0;
    this.interval = intervalForScore(0);
    this.timer = 0;
    this.food = spawnFood(this.cols, this.rows, this.snake.positions, this.rng);
  }
}
