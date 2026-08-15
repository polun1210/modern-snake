import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game/Game.js';
import { Storage } from '../src/storage/Storage.js';
import { GamePhase } from '../src/core/GameState.js';
import { Direction, BASE_INTERVAL } from '../src/core/constants.js';

function memoryStore() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    _map: m,
  };
}

function makeRng(values) {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)] ?? 0.37;
}

/** Default rng places food at (11,10) — one cell in front of the head. */
function makeGame(rngValues = [0.55, 0.48]) {
  const rng = makeRng(rngValues);
  const storage = new Storage(memoryStore());
  const game = new Game({ cols: 21, rows: 21, rng, storage });
  return { game, storage };
}

function startPlaying(game) {
  game.startGame();
  game.update(3020); // run the whole countdown (3 x 800ms + GO)
  return game;
}

/** Advance exactly one game tick, whatever the current interval is. */
function tick(game) {
  game.update(game.interval + 1);
}

test('startGame goes MENU -> READY and resets the session', () => {
  const { game } = makeGame();
  assert.equal(game.startGame(), true);
  assert.equal(game.state.phase, GamePhase.READY);
  assert.equal(game.score, 0);
  assert.equal(game.snake.length, 4);
  assert.ok(game.food);
  // double start from READY is rejected
  assert.equal(game.startGame(), false);
});

test('countdown completes into PLAYING with the snake spawned', () => {
  const { game } = makeGame();
  startPlaying(game);
  assert.equal(game.state.phase, GamePhase.PLAYING);
  assert.equal(game.snake.length, 4);
  assert.ok(game.food);
});

test('snake moves every tick using the configured interval', () => {
  const { game } = makeGame();
  startPlaying(game);
  const head = { ...game.snake.head };
  tick(game);
  assert.deepEqual(game.snake.head, { x: head.x + 1, y: head.y });
});

test('movement is tick-based, not frame-based', () => {
  const { game } = makeGame();
  startPlaying(game);
  game.interval = 10; // explicit small interval for this timing test
  const a = { ...game.snake.head };
  game.update(5); // half a tick — no movement
  assert.deepEqual(game.snake.head, a);
  game.update(5); // completes the tick — one step
  assert.notDeepEqual(game.snake.head, a);
});

test('eating food grows the snake, raises score and emits eat', () => {
  const { game } = makeGame();
  startPlaying(game);
  const events = [];
  game.on((t, d) => t === 'eat' && events.push(d));

  tick(game); // head (11,10) == food
  assert.equal(game.score, 1);
  assert.equal(game.snake.length, 5);
  assert.equal(game.interval, BASE_INTERVAL - 5);
  assert.equal(events.length, 1);
  assert.ok(game.food); // new food spawned
});

test('new food never spawns on the snake', () => {
  const { game } = makeGame();
  startPlaying(game);
  tick(game); // eat
  const snakeCells = new Set(game.snake.positions.map((p) => `${p.x},${p.y}`));
  assert.equal(snakeCells.has(`${game.food.x},${game.food.y}`), false);
});

test('wall collision triggers GAME_OVER and emits gameover', () => {
  const { game, storage } = makeGame();
  startPlaying(game);
  const events = [];
  game.on((t, d) => t === 'gameover' && events.push(d));

  game.queueDirection(Direction.UP);
  for (let i = 0; i < 11; i++) tick(game); // (10,9)..(10,0) then (10,-1)

  assert.equal(game.state.phase, GamePhase.GAME_OVER);
  assert.equal(events.length, 1);
  assert.equal(events[0].reason, 'wall');
  assert.equal(storage.getHighScore(), game.score);
});

test('self collision triggers GAME_OVER (after growing once)', () => {
  const { game } = makeGame(); // food at (11,10), grows the snake on tick 1
  startPlaying(game);

  tick(game); // eat -> length 5, head (11,10)
  game.queueDirection(Direction.UP);
  game.queueDirection(Direction.LEFT);
  tick(game); // up   -> head (11,9)
  game.queueDirection(Direction.DOWN); // buffer has room now
  tick(game); // left -> head (10,9)
  tick(game); // down -> head (10,10) = body

  assert.equal(game.state.phase, GamePhase.GAME_OVER);
  assert.equal(game.score, 1);
});

test('input buffer is capped so stale turns cannot pile up', () => {
  const { game } = makeGame([0.01, 0.02]);
  startPlaying(game);
  assert.equal(game.queueDirection(Direction.UP), true);
  assert.equal(game.queueDirection(Direction.LEFT), true);
  assert.equal(game.queueDirection(Direction.DOWN), false); // buffer full (max 2)
  assert.equal(game.queue.length, 2);
});

test('queueDirection buffers rapid inputs in order (no lost turns)', () => {
  const { game } = makeGame([0.01, 0.02]); // food parked at (0,0)
  startPlaying(game);
  game.queueDirection(Direction.UP);
  game.queueDirection(Direction.LEFT);
  tick(game);
  assert.deepEqual(game.snake.head, { x: 10, y: 9 }); // UP applied first
  tick(game);
  assert.deepEqual(game.snake.head, { x: 9, y: 9 }); // LEFT applied next
});

test('queueDirection rejects an immediate reverse (E03)', () => {
  const { game } = makeGame([0.01, 0.02]);
  startPlaying(game);
  assert.equal(game.queueDirection(Direction.UP), true);
  assert.equal(game.queueDirection(Direction.DOWN), false); // reverse of buffered UP
  tick(game);
  assert.deepEqual(game.snake.head, { x: 10, y: 9 });
  tick(game);
  assert.deepEqual(game.snake.head, { x: 10, y: 8 }); // kept going up, never down
});

test('queueDirection is ignored outside PLAYING (E04/E05)', () => {
  const { game } = makeGame();
  assert.equal(game.queueDirection(Direction.UP), false); // MENU
  game.startGame();
  assert.equal(game.queueDirection(Direction.UP), false); // READY
  startPlaying(game);
  game.pause();
  assert.equal(game.queueDirection(Direction.UP), false); // PAUSED
  // force game over for the final check
  game.resume();
  game.update(620); // resume's brief "GO" beat completes -> back to PLAYING
  game.queueDirection(Direction.UP);
  for (let i = 0; i < 11; i++) tick(game);
  assert.equal(game.state.phase, GamePhase.GAME_OVER);
  assert.equal(game.queueDirection(Direction.UP), false); // GAME_OVER
});

test('pause freezes the simulation; resume continues it', () => {
  const { game } = makeGame([0.01, 0.02]);
  startPlaying(game);
  assert.equal(game.pause(), true);
  const head = { ...game.snake.head };
  game.update(1000); // even a huge dt must not move the snake
  assert.deepEqual(game.snake.head, head);

  assert.equal(game.resume(), true);
  assert.equal(game.state.phase, GamePhase.READY); // brief "GO" beat, not an instant snap back
  game.update(620); // completes the resume countdown
  assert.equal(game.state.phase, GamePhase.PLAYING);

  tick(game);
  assert.notDeepEqual(game.snake.head, head);
});

test('game over -> play again -> fresh session (AC-009)', () => {
  const { game, storage } = makeGame();
  startPlaying(game);
  game.queueDirection(Direction.UP);
  for (let i = 0; i < 11; i++) tick(game);
  assert.equal(game.state.phase, GamePhase.GAME_OVER);

  assert.equal(game.startGame(), true);
  assert.equal(game.state.phase, GamePhase.READY);
  assert.equal(game.score, 0);
  assert.equal(game.snake.length, 4);
  assert.equal(storage.getHighScore(), 0); // score was 0 in the death run
});

test('high score is persisted and reported as new', () => {
  const { game, storage } = makeGame();
  startPlaying(game);
  const events = [];
  game.on((t, d) => t === 'gameover' && events.push(d));

  tick(game); // eat -> score 1
  game.queueDirection(Direction.UP);
  for (let i = 0; i < 11; i++) tick(game);

  assert.equal(storage.getHighScore(), 1);
  assert.equal(game.snapshot.highScore, 1);
  assert.equal(events[0].newHighScore, true);

  // Second run with the same score must not be flagged as new
  game.startGame();
  game.update(3020);
  tick(game); // eat -> score 1
  game.queueDirection(Direction.UP);
  for (let i = 0; i < 11; i++) tick(game);
  assert.equal(events[events.length - 1].newHighScore, false);
});

test('high score survives a new session without being lowered', () => {
  const { game, storage } = makeGame();
  startPlaying(game);
  tick(game); // eat -> score 1
  game.queueDirection(Direction.UP);
  for (let i = 0; i < 11; i++) tick(game);
  assert.equal(storage.getHighScore(), 1);

  game.startGame();
  game.update(3020);
  tick(game); // eat -> score 1 again (equal, must not lower)
  game.queueDirection(Direction.UP);
  for (let i = 0; i < 11; i++) tick(game);
  assert.equal(storage.getHighScore(), 1);
});

test('goToMenu returns to MENU from pause or game over', () => {
  const { game } = makeGame();
  startPlaying(game);
  assert.equal(game.pause(), true);
  assert.equal(game.goToMenu(), true);
  assert.equal(game.state.phase, GamePhase.MENU);

  startPlaying(game);
  game.queueDirection(Direction.UP);
  for (let i = 0; i < 11; i++) tick(game);
  assert.equal(game.goToMenu(), true);
  assert.equal(game.state.phase, GamePhase.MENU);
});

test('snapshot exposes plain serialisable data', () => {
  const { game } = makeGame();
  startPlaying(game);
  const snap = game.snapshot;
  assert.equal(snap.phase, GamePhase.PLAYING);
  assert.equal(snap.score, 0);
  assert.ok(Array.isArray(snap.snake));
  assert.ok(snap.food);
  assert.equal(snap.direction, Direction.RIGHT);
});
