import { test } from 'node:test';
import assert from 'node:assert/strict';
import { intervalForScore } from '../src/game/Difficulty.js';
import { BASE_INTERVAL, MIN_INTERVAL, SPEED_STEP } from '../src/core/constants.js';

test('starts at the base interval', () => {
  assert.equal(intervalForScore(0), BASE_INTERVAL);
});

test('speeds up gradually with score', () => {
  assert.ok(intervalForScore(3) < intervalForScore(0));
  assert.ok(intervalForScore(8) < intervalForScore(3));
});

test('never drops below the minimum interval', () => {
  for (let s = 0; s < 200; s++) {
    assert.ok(intervalForScore(s) >= MIN_INTERVAL);
  }
});

test('reduces by SPEED_STEP per food until the floor', () => {
  assert.equal(intervalForScore(1), BASE_INTERVAL - SPEED_STEP);
  const floorAt = Math.ceil((BASE_INTERVAL - MIN_INTERVAL) / SPEED_STEP);
  assert.equal(intervalForScore(floorAt), MIN_INTERVAL);
  assert.equal(intervalForScore(9999), MIN_INTERVAL);
});

test('negative scores are treated as score 0', () => {
  assert.equal(intervalForScore(-5), BASE_INTERVAL);
});
