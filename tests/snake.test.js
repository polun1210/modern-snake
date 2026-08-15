import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Snake } from '../src/game/Snake.js';
import { Direction } from '../src/core/constants.js';

function makeSnake() {
  return new Snake({ cols: 21, rows: 21 });
}

test('starts at center heading right with START_LENGTH segments', () => {
  const s = makeSnake();
  assert.equal(s.length, 4);
  assert.deepEqual(s.head, { x: 10, y: 10 });
  assert.equal(s.direction, Direction.RIGHT);
});

test('peekNext computes the head position one step ahead', () => {
  const s = makeSnake();
  assert.deepEqual(s.peekNext(Direction.RIGHT), { x: 11, y: 10 });
  assert.deepEqual(s.peekNext(Direction.UP), { x: 10, y: 9 });
  assert.deepEqual(s.peekNext(Direction.DOWN), { x: 10, y: 11 });
  assert.deepEqual(s.peekNext(Direction.LEFT), { x: 9, y: 10 });
});

test('move advances the head without growing by default', () => {
  const s = makeSnake();
  const tail = s.move(Direction.RIGHT, false);
  assert.deepEqual(s.head, { x: 11, y: 10 });
  assert.equal(s.length, 4);
  assert.deepEqual(tail, { x: 7, y: 10 });
});

test('move grows when requested and keeps the tail', () => {
  const s = makeSnake();
  const tail = s.move(Direction.RIGHT, true);
  assert.equal(s.length, 5);
  assert.equal(tail, null);
  assert.deepEqual(s.head, { x: 11, y: 10 });
});

test('setDirection accepts a perpendicular turn', () => {
  const s = makeSnake();
  assert.equal(s.setDirection(Direction.UP), true);
  assert.equal(s.direction, Direction.UP);
});

test('setDirection rejects the direct opposite', () => {
  const s = makeSnake();
  assert.equal(s.setDirection(Direction.LEFT), false);
  assert.equal(s.direction, Direction.RIGHT);
});

test('setDirection rejects same direction and invalid values', () => {
  const s = makeSnake();
  assert.equal(s.setDirection(Direction.RIGHT), false);
  assert.equal(s.setDirection(null), false);
  assert.equal(s.setDirection('diagonal'), false);
});

test('contains detects body cells and honours excludeHead/excludeTail', () => {
  const s = makeSnake();
  assert.equal(s.contains(9, 10), true);
  assert.equal(s.contains(5, 5), false);
  assert.equal(s.contains(10, 10, { excludeHead: true }), false);
  assert.equal(s.contains(7, 10, { excludeTail: true }), false);
});
