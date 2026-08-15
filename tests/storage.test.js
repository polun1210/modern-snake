import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Storage } from '../src/storage/Storage.js';

function memoryStore() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    _map: m,
  };
}

test('starts at high score 0', () => {
  const s = new Storage(memoryStore());
  assert.equal(s.getHighScore(), 0);
});

test('saves a new high score and persists it', () => {
  const store = memoryStore();
  const s = new Storage(store);
  assert.equal(s.saveHighScore(12), true);
  assert.equal(s.getHighScore(), 12);

  const reloaded = new Storage(store);
  assert.equal(reloaded.getHighScore(), 12);
});

test('does not save a lower or equal score', () => {
  const store = memoryStore();
  const s = new Storage(store);
  s.saveHighScore(10);
  assert.equal(s.saveHighScore(8), false);
  assert.equal(s.saveHighScore(10), false);
  assert.equal(s.getHighScore(), 10);
});

test('sound preference defaults to on and can be toggled', () => {
  const store = memoryStore();
  const s = new Storage(store);
  assert.equal(s.getSoundEnabled(), true);
  s.setSoundEnabled(false);
  assert.equal(s.getSoundEnabled(), false);
  assert.equal(new Storage(store).getSoundEnabled(), false);
});

test('reduced motion defaults to the OS preference and can be toggled', () => {
  const store = memoryStore();
  const s = new Storage(store);
  assert.equal(s.getReducedMotion(false), false);
  assert.equal(s.getReducedMotion(true), true); // no explicit choice yet -> follows system

  s.setReducedMotion(true);
  assert.equal(s.getReducedMotion(false), true); // explicit choice now wins over system
  assert.equal(new Storage(store).getReducedMotion(false), true);
});

test('garbage persisted values fall back to 0 / true', () => {
  const store = memoryStore();
  store.setItem('modern-snake:high-score', 'not-a-number');
  const s = new Storage(store);
  assert.equal(s.getHighScore(), 0);
});

test('works entirely in-memory when localStorage is unavailable (E07)', () => {
  const s = new Storage(null);
  assert.equal(s.saveHighScore(7), true);
  assert.equal(s.getHighScore(), 7);
  assert.equal(s.getSoundEnabled(), true);
});

test('never throws when the store misbehaves', () => {
  const broken = {
    getItem() {
      throw new Error('denied');
    },
    setItem() {
      throw new Error('denied');
    },
  };
  const s = new Storage(broken);
  assert.equal(s.getHighScore(), 0);
  assert.equal(s.saveHighScore(9), true);
  assert.equal(s.getHighScore(), 9);
});
