/**
 * Small persistence wrapper over localStorage.
 * Falls back to in-memory storage when localStorage is unavailable (E07),
 * and never throws when a browser blocks storage access.
 */

const PREFIX = 'modern-snake:';
const KEYS = Object.freeze({
  highScore: `${PREFIX}high-score`,
  sound: `${PREFIX}sound`,
  reducedMotion: `${PREFIX}reduced-motion`,
});

function resolveStore() {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    /* storage access blocked */
  }
  return null;
}

export class Storage {
  constructor(store = resolveStore()) {
    this.store = store;
    this.memory = new Map();
  }

  get(key) {
    if (this.store) {
      try {
        const v = this.store.getItem(key);
        if (v != null) return v;
      } catch {
        /* fall through to memory */
      }
    }
    return this.memory.get(key) ?? null;
  }

  set(key, value) {
    if (this.store) {
      try {
        this.store.setItem(key, value);
        return;
      } catch {
        /* fall through to memory */
      }
    }
    this.memory.set(key, value);
  }

  getHighScore() {
    const raw = this.get(KEYS.highScore);
    const n = Number.parseInt(raw, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }

  /** Persists only when the new score beats the stored one. Returns true on save. */
  saveHighScore(score) {
    if (score > this.getHighScore()) {
      this.set(KEYS.highScore, String(score));
      return true;
    }
    return false;
  }

  getSoundEnabled() {
    const raw = this.get(KEYS.sound);
    return raw == null ? true : raw === '1';
  }

  setSoundEnabled(on) {
    this.set(KEYS.sound, on ? '1' : '0');
  }

  /**
   * `systemDefault` (the OS `prefers-reduced-motion` value) is only used the
   * first time, before the player has ever chosen a value explicitly.
   */
  getReducedMotion(systemDefault = false) {
    const raw = this.get(KEYS.reducedMotion);
    return raw == null ? systemDefault : raw === '1';
  }

  setReducedMotion(on) {
    this.set(KEYS.reducedMotion, on ? '1' : '0');
  }
}
