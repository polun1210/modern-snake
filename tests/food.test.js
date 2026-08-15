import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnFood } from '../src/game/Food.js';
import { Snake } from '../src/game/Snake.js';

function rngFrom(values) {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)] ?? 0.5;
}

test('spawns food not on the snake', () => {
  const snake = new Snake({ cols: 21, rows: 21 });
  const rng = rngFrom([0.5, 0.5]); // would be cell (10,10) — the snake's head
  const food = spawnFood(21, 21, snake.positions, rng);
  assert.ok(food);
  assert.equal(snake.contains(food.x, food.y), false);
});

test('food position is inside the board', () => {
  const rng = rngFrom([0.01, 0.99]);
  const food = spawnFood(21, 21, [], rng);
  assert.ok(food.x >= 0 && food.x < 21);
  assert.ok(food.y >= 0 && food.y < 21);
});

test('returns null when the board is completely full (no infinite loop)', () => {
  const cells = [];
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) cells.push({ x, y });
  const food = spawnFood(2, 2, cells, () => 0.5);
  assert.equal(food, null);
});

test('deterministic rng yields deterministic food', () => {
  const a = spawnFood(21, 21, [], rngFrom([0.3, 0.4]));
  const b = spawnFood(21, 21, [], rngFrom([0.3, 0.4]));
  assert.deepEqual(a, b);
});

test('falls back to a deterministic scan when sampling misses', () => {
  // rng always returns a cell occupied by the snake — retries exhaust and
  // the scan must find a free cell.
  const snake = new Snake({ cols: 21, rows: 21 });
  const food = spawnFood(21, 21, snake.positions, () => 0.5);
  assert.ok(food);
  assert.equal(snake.contains(food.x, food.y), false);
});
