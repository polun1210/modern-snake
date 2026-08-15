import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Snake } from '../src/game/Snake.js';
import { Direction } from '../src/core/constants.js';
import {
  isWallCollision,
  isSelfCollision,
  isFoodCollision,
} from '../src/game/Collision.js';

test('wall collision on each boundary', () => {
  assert.equal(isWallCollision({ x: -1, y: 5 }, 21, 21), true);
  assert.equal(isWallCollision({ x: 21, y: 5 }, 21, 21), true);
  assert.equal(isWallCollision({ x: 5, y: -1 }, 21, 21), true);
  assert.equal(isWallCollision({ x: 5, y: 21 }, 21, 21), true);
  assert.equal(isWallCollision({ x: 0, y: 0 }, 21, 21), false);
  assert.equal(isWallCollision({ x: 20, y: 20 }, 21, 21), false);
});

test('self collision detects head entering the body', () => {
  const snake = new Snake({ cols: 21, rows: 21 });
  snake.move(Direction.UP, false);
  assert.equal(isSelfCollision({ x: 10, y: 10 }, snake, { growing: false }), true);
});

test('self collision ignores the tail when it is about to vacate', () => {
  const snake = new Snake({ cols: 21, rows: 21 });
  const tail = snake.positions[snake.positions.length - 1];
  assert.equal(isSelfCollision(tail, snake, { growing: false }), false);
  assert.equal(isSelfCollision(tail, snake, { growing: true }), true);
});

test('food collision compares head to food position', () => {
  assert.equal(isFoodCollision({ x: 5, y: 5 }, { x: 5, y: 5 }), true);
  assert.equal(isFoodCollision({ x: 6, y: 5 }, { x: 5, y: 5 }), false);
  assert.equal(isFoodCollision({ x: 5, y: 5 }, null), false);
});
