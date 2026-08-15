/** Difficulty curve — pure function mapping score -> tick interval (ms). */

import { BASE_INTERVAL, MIN_INTERVAL, SPEED_STEP } from '../core/constants.js';

/**
 * Gradual, deterministic speed-up tied to player success.
 * Score 0 -> BASE_INTERVAL, shrinking by SPEED_STEP per food until MIN_INTERVAL.
 */
export function intervalForScore(score) {
  const interval = BASE_INTERVAL - Math.max(0, score) * SPEED_STEP;
  return Math.max(MIN_INTERVAL, interval);
}
