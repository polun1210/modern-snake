/**
 * AudioManager — procedural sound effects via the Web Audio API.
 * No audio files required. All sounds are short, quiet and shaped with
 * quick attack/release envelopes so they never grate or loop endlessly.
 *
 * The AudioContext is created lazily on the first user gesture to satisfy
 * browser autoplay policies (audio.unlock()).
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
  }

  /** Must be called from a user gesture at least once. */
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.45 : 0;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.master) this.master.gain.value = on ? 0.45 : 0;
  }

  /** Core primitive: a single shaped tone. */
  _tone({ freq, type = 'sine', dur = 0.1, end = null, vol = 1, delay = 0 }) {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (end != null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, end), t0 + dur);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  click() {
    this._tone({ freq: 260, type: 'square', dur: 0.07, vol: 0.5 });
    this._tone({ freq: 520, type: 'sine', dur: 0.06, delay: 0.02, vol: 0.35 });
  }

  count() {
    this._tone({ freq: 340, type: 'sine', dur: 0.08, vol: 0.55 });
  }

  go() {
    this._tone({ freq: 620, type: 'sine', dur: 0.22, vol: 0.6 });
    this._tone({ freq: 930, type: 'sine', dur: 0.2, delay: 0.02, vol: 0.4 });
  }

  eat() {
    this._tone({ freq: 620, type: 'sine', dur: 0.09, vol: 0.6 });
    this._tone({ freq: 880, type: 'sine', dur: 0.12, delay: 0.06, vol: 0.45 });
    this._tone({ freq: 1240, type: 'sine', dur: 0.14, delay: 0.12, vol: 0.3 });
  }

  pause() {
    this._tone({ freq: 300, type: 'triangle', dur: 0.12, vol: 0.5 });
    this._tone({ freq: 220, type: 'triangle', dur: 0.16, delay: 0.1, vol: 0.5 });
  }

  resume() {
    this._tone({ freq: 220, type: 'triangle', dur: 0.12, vol: 0.5 });
    this._tone({ freq: 300, type: 'triangle', dur: 0.16, delay: 0.1, vol: 0.5 });
  }

  gameOver() {
    this._tone({ freq: 320, type: 'sawtooth', dur: 0.5, end: 90, vol: 0.45 });
    this._tone({ freq: 640, type: 'square', dur: 0.3, end: 120, vol: 0.2, delay: 0.05 });
  }

  newHigh() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) =>
      this._tone({ freq: f, type: 'sine', dur: 0.16, vol: 0.5, delay: i * 0.09 })
    );
  }

  death() {
    this._tone({ freq: 200, type: 'sawtooth', dur: 0.3, end: 60, vol: 0.4 });
  }
}
