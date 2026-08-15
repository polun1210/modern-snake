import { Direction } from '../core/constants.js';

const CELL = 20; // logical pixels per grid cell
const PAD = 2;   // inset of a snake segment inside its cell

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Renderer — Canvas 2D. Renders the whole board every animation frame and
 * interpolates snake movement between ticks so motion stays smooth even at
 * low tick rates. Owns all visual juice (particles, popups, screen shake).
 */
export class Renderer {
  constructor(canvas, { cols, rows } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cols = cols;
    this.rows = rows;
    this.cell = CELL;
    this.width = cols * CELL;
    this.height = rows * CELL;

    this.dpr = 1;
    this.prevSnake = null;
    this.snake = null;
    this.food = null;
    this.direction = Direction.RIGHT;
    this.highScore = 0;

    this.particles = [];
    this.popups = [];
    this.shake = 0;
    this.shakeTime = 0;
    this.deathFlash = 0;
    this.time = 0;

    this.reducedMotion =
      typeof matchMedia === 'function' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.resize();
  }

  /** Re-scale the backing store for crispness on high-DPI screens. */
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = (typeof devicePixelRatio === 'number' && devicePixelRatio > 1)
      ? devicePixelRatio
      : 1;
    this.dpr = dpr;
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const scale = rect.width > 0 ? this.width / rect.width : 1;
    this.ctx.scale(scale, scale);
  }

  /** Lets Settings override the OS-level `prefers-reduced-motion` choice. */
  setReducedMotion(on) {
    this.reducedMotion = !!on;
  }

  reset() {
    this.prevSnake = null;
    this.snake = null;
    this.particles.length = 0;
    this.popups.length = 0;
    this.shake = 0;
    this.deathFlash = 0;
  }

  startShake(magnitude = 5, duration = 380) {
    if (this.reducedMotion) return;
    this.shake = magnitude;
    this.shakeTime = duration;
  }

  burst(x, y, { color = '#ff5d8f', count = 14, power = 5 } = {}) {
    if (this.reducedMotion) return;
    const cx = (x + 0.5) * this.cell;
    const cy = (y + 0.5) * this.cell;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.4 + Math.random() * 0.9) * power;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 380 + Math.random() * 240,
        maxLife: 620,
        size: 1.5 + Math.random() * 2.2,
        color,
      });
    }
  }

  scorePopup(x, y, text = '+1') {
    if (this.reducedMotion) return;
    this.popups.push({
      x: (x + 0.5) * this.cell,
      y: (y + 0.4) * this.cell,
      text,
      life: 760,
      maxLife: 760,
    });
  }

  /**
   * Render one frame.
   * @param {object} snapshot game snapshot
   * @param {number} progress 0..1 time elapsed within the current tick
   * @param {number} dt elapsed ms since last frame
   */
  render(snapshot, progress, dt) {
    this.time += dt;
    if (snapshot.phase === 'playing' || snapshot.phase === 'ready') {
      this._storeSnake(snapshot);
    }
    this.food = snapshot.food;
    this.direction = snapshot.direction || this.direction;
    this.highScore = snapshot.highScore;

    this._updateFx(dt);

    this.ctx.clearRect(0, 0, this.width, this.height);

    this.ctx.save();
    if (this.shake > 0) {
      this.ctx.translate(
        (Math.random() - 0.5) * this.shake,
        (Math.random() - 0.5) * this.shake
      );
    }

    this._drawBackground();
    this._drawFood();
    this._drawSnake(progress);
    this._drawParticles();
    this._drawPopups();

    this.ctx.restore();
  }

  _storeSnake(snapshot) {
    const incoming = snapshot.snake;
    if (!this.snake) {
      this.snake = incoming;
      return;
    }
    this.prevSnake = this.snake;
    this.snake = incoming;
  }

  _updateFx(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * (dt / 16.6);
      p.y += p.vy * (dt / 16.6);
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      p.y -= 0.5 * (dt / 16.6);
    }
    if (this.shake > 0) {
      this.shakeTime -= dt;
      this.shake = this.shakeTime > 0 ? this.shake * 0.92 : 0;
    }
    if (this.deathFlash > 0) {
      this.deathFlash -= dt;
    }
  }

  _drawBackground() {
    const ctx = this.ctx;
    ctx.fillStyle = '#0e1526';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.strokeStyle = 'rgba(140,160,220,0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < this.cols; x++) {
      ctx.moveTo(x * this.cell + 0.5, 0);
      ctx.lineTo(x * this.cell + 0.5, this.height);
    }
    for (let y = 1; y < this.rows; y++) {
      ctx.moveTo(0, y * this.cell + 0.5);
      ctx.lineTo(this.width, y * this.cell + 0.5);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(140,160,220,0.12)';
    ctx.strokeRect(0.5, 0.5, this.width - 1, this.height - 1);
  }

  _drawFood() {
    if (!this.food) return;
    const ctx = this.ctx;
    const cx = (this.food.x + 0.5) * this.cell;
    const cy = (this.food.y + 0.5) * this.cell;

    const pulse = this.reducedMotion ? 1 : 1 + Math.sin(this.time / 140) * 0.1;
    const r = this.cell * 0.32 * pulse;

    const grad = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 2.6);
    grad.addColorStop(0, 'rgba(255,93,143,0.55)');
    grad.addColorStop(1, 'rgba(255,93,143,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.6, 0, Math.PI * 2);
    ctx.fill();

    const core = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
    core.addColorStop(0, '#ffb3c9');
    core.addColorStop(0.45, '#ff5d8f');
    core.addColorStop(1, '#e83268');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawSnake(progress) {
    if (!this.snake) return;
    const ctx = this.ctx;
    const cells = [];
    const prev = this.prevSnake;
    const p = prev ? Math.min(1, Math.max(0, progress)) : 1;

    for (let i = 0; i < this.snake.length; i++) {
      const cur = this.snake[i];
      let px = cur.x;
      let py = cur.y;
      if (prev && i < prev.length) {
        px = prev[i].x + (cur.x - prev[i].x) * p;
        py = prev[i].y + (cur.y - prev[i].y) * p;
      }
      cells.push({ x: px, y: py });
    }

    const death = this.deathFlash > 0;

    // body (tail -> head so the head overlaps)
    for (let i = cells.length - 1; i >= 1; i--) {
      const c = cells[i];
      const t = i / Math.max(1, cells.length - 1);
      const col = death
        ? `rgba(255,120,140,${0.25 + 0.75 * (1 - t)})`
        : this._bodyColor(t);
      this._drawSegmentAt(c.x, c.y, col);
      if (death) continue;
      // subtle inner highlight
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      roundRect(
        ctx,
        c.x * this.cell + PAD + 2,
        c.y * this.cell + PAD + 2,
        this.cell - PAD * 2 - 4,
        this.cell - PAD * 2 - 4,
        3
      );
      ctx.fill();
    }

    // head
    const head = cells[0];
    const headCol = death ? 'rgba(255,140,160,1)' : '#35f0a1';
    this._drawHead(head.x, head.y, headCol, death);
  }

  _bodyColor(t) {
    const r = Math.round(40 + t * 18);
    const g = Math.round(235 - t * 30);
    const b = Math.round(150 - t * 40);
    return `rgb(${r},${g},${b})`;
  }

  _drawSegmentAt(x, y, col) {
    const ctx = this.ctx;
    ctx.fillStyle = col;
    roundRect(ctx, x * this.cell + PAD, y * this.cell + PAD, this.cell - PAD * 2, this.cell - PAD * 2, 4);
    ctx.fill();
  }

  _drawHead(x, y, col, death) {
    const ctx = this.ctx;
    const cx = (x + 0.5) * this.cell;
    const cy = (y + 0.5) * this.cell;

    if (!this.reducedMotion && !death) {
      const glow = ctx.createRadialGradient(cx, cy, this.cell * 0.2, cx, cy, this.cell * 1.4);
      glow.addColorStop(0, 'rgba(53,240,161,0.4)');
      glow.addColorStop(1, 'rgba(53,240,161,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, this.cell * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = col;
    roundRect(ctx, x * this.cell + PAD - 1, y * this.cell + PAD - 1, this.cell - PAD * 2 + 2, this.cell - PAD * 2 + 2, 6);
    ctx.fill();

    if (death) {
      ctx.fillStyle = '#ffd6dd';
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // eyes looking along the travel direction
    ctx.fillStyle = '#0a2a1d';
    const d = this.direction;
    const dx = d === Direction.LEFT ? -1 : d === Direction.RIGHT ? 1 : 0;
    const dy = d === Direction.UP ? -1 : d === Direction.DOWN ? 1 : 0;
    const px = -dy;
    const py = dx;
    const eyeOff = this.cell * 0.18;
    const fwdOff = this.cell * 0.15;

    const eyes = [
      { x: cx + px * eyeOff + dx * fwdOff, y: cy + py * eyeOff + dy * fwdOff },
      { x: cx - px * eyeOff + dx * fwdOff, y: cy - py * eyeOff + dy * fwdOff },
    ];
    for (const e of eyes) {
      ctx.beginPath();
      ctx.arc(e.x, e.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawParticles() {
    const ctx = this.ctx;
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawPopups() {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of this.popups) {
      const t = 1 - p.life / p.maxLife;
      const a = p.life < 240 ? p.life / 240 : 1;
      ctx.globalAlpha = a;
      ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#35f0a1';
      ctx.shadowColor = 'rgba(53,240,161,0.8)';
      ctx.shadowBlur = 8;
      ctx.fillText(p.text, p.x, p.y + t * 6);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
  }
}
