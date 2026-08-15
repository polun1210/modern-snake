import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameStateMachine, GamePhase } from '../src/core/GameState.js';

test('starts in MENU', () => {
  const s = new GameStateMachine();
  assert.equal(s.phase, GamePhase.MENU);
});

test('valid transitions', () => {
  const s = new GameStateMachine();
  assert.equal(s.transition(GamePhase.READY), true);
  assert.equal(s.transition(GamePhase.PLAYING), true);
  assert.equal(s.transition(GamePhase.PAUSED), true);
  assert.equal(s.transition(GamePhase.PLAYING), true);
  assert.equal(s.transition(GamePhase.GAME_OVER), true);
  assert.equal(s.transition(GamePhase.READY), true);
  assert.equal(s.transition(GamePhase.MENU), true);
});

test('invalid transitions are rejected', () => {
  const s = new GameStateMachine();
  assert.equal(s.transition(GamePhase.PLAYING), false);
  assert.equal(s.transition(GamePhase.PAUSED), false);
  assert.equal(s.transition(GamePhase.GAME_OVER), false);
  assert.equal(s.phase, GamePhase.MENU);
});

test('cannot game over from PAUSED', () => {
  const s = new GameStateMachine(GamePhase.PLAYING);
  s.transition(GamePhase.PAUSED);
  assert.equal(s.transition(GamePhase.GAME_OVER), false);
  assert.equal(s.phase, GamePhase.PAUSED);
});

test('game over -> restart path', () => {
  const s = new GameStateMachine();
  s.transition(GamePhase.READY);
  s.transition(GamePhase.PLAYING);
  s.transition(GamePhase.GAME_OVER);
  assert.equal(s.transition(GamePhase.READY), true);
  assert.equal(s.transition(GamePhase.MENU), true);
});

test('can() is a pure check that does not mutate', () => {
  const s = new GameStateMachine();
  assert.equal(s.can(GamePhase.READY), true);
  assert.equal(s.phase, GamePhase.MENU);
});
