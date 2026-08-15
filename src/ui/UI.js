import { GamePhase } from '../core/GameState.js';
import { Direction } from '../core/constants.js';

const $ = (id) => document.getElementById(id);

const pad = (n) => String(Math.max(0, n)).padStart(4, '0');

/**
 * UI — owns every DOM screen (menu / ready / pause / game over / HUD /
 * D-pad) and translates clicks into abstract actions. No game logic here.
 */
export class UI {
  constructor({ storage, audio, onAction }) {
    this.storage = storage;
    this.audio = audio;
    this.onAction = onAction;

    this.el = {
      hud: $('btn-pause').closest('.hud'),
      hudScore: $('hud-score'),
      hudHigh: $('hud-high'),
      screenMenu: $('screen-menu'),
      screenSettings: $('screen-settings'),
      screenReady: $('screen-ready'),
      screenPause: $('screen-pause'),
      screenGameOver: $('screen-gameover'),
      screenError: $('screen-error'),
      menuHigh: $('menu-high'),
      countdown: $('countdown'),
      finalScore: $('final-score'),
      finalHigh: $('final-high'),
      newHigh: $('new-high'),
      soundBtn: $('btn-sound'),
      soundLabel: $('sound-label'),
      iconSoundOn: $('icon-sound-on'),
      iconSoundOff: $('icon-sound-off'),
      reducedMotionBtn: $('btn-reduced-motion'),
      reducedMotionLabel: $('reduced-motion-label'),
      dpad: $('dpad'),
    };

    this.isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
    this.systemReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this._countdownAnims = [];
  }

  init() {
    this._bindButtons();
    this._bindDpad();
    this._bindSettings();
    this._applySoundState(this.storage.getSoundEnabled());
    this._setReducedMotion(this.storage.getReducedMotion(this.systemReducedMotion));
    this.showScreen(GamePhase.MENU);
  }

  _bindButtons() {
    const bind = (id, action) => {
      const btn = $(id);
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.onAction(action);
      });
    };
    bind('btn-play', 'play');
    bind('btn-again', 'play');
    bind('btn-pause', 'pause');
    bind('btn-resume', 'resume');
    bind('btn-restart', 'restart');
    bind('btn-to-menu', 'menu');
    bind('btn-go-menu', 'menu');

    this.el.soundBtn.addEventListener('click', () => {
      this.audio.unlock();
      const next = !this.storage.getSoundEnabled();
      this.storage.setSoundEnabled(next);
      this.audio.setEnabled(next);
      this._applySoundState(next);
      this.onAction('soundToggle');
    });
  }

  _bindSettings() {
    $('btn-settings').addEventListener('click', () => {
      this.audio.unlock();
      this.el.screenMenu.hidden = true;
      this.el.screenSettings.hidden = false;
    });
    $('btn-settings-back').addEventListener('click', () => {
      this.el.screenSettings.hidden = true;
      this.el.screenMenu.hidden = false;
    });
    this.el.reducedMotionBtn.addEventListener('click', () => {
      this.audio.unlock();
      this._setReducedMotion(!this._reducedMotion);
    });
  }

  _setReducedMotion(on) {
    this._reducedMotion = on;
    this.storage.setReducedMotion(on);
    document.body.classList.toggle('reduced-motion', on);
    this.el.reducedMotionBtn.setAttribute('aria-pressed', String(on));
    this.el.reducedMotionLabel.textContent = `Reduced Motion: ${on ? 'On' : 'Off'}`;
    this.onAction('reducedMotionToggle', on);
  }

  _bindDpad() {
    const map = {
      up: Direction.UP,
      down: Direction.DOWN,
      left: Direction.LEFT,
      right: Direction.RIGHT,
    };
    this.el.dpad.querySelectorAll('.dpad__btn').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlock();
        const dir = map[btn.dataset.dir];
        if (dir) this.onAction('direction', dir);
      });
    });
  }

  _applySoundState(on) {
    this.el.soundBtn.setAttribute('aria-pressed', String(on));
    this.el.iconSoundOn.hidden = !on;
    this.el.iconSoundOff.hidden = on;
    this.el.soundLabel.textContent = `Sound: ${on ? 'On' : 'Off'}`;
  }

  /* ---------------- Screens ---------------- */

  showScreen(phase) {
    const { el } = this;
    el.screenMenu.hidden = phase !== GamePhase.MENU;
    el.screenSettings.hidden = true;
    el.screenReady.hidden = phase !== GamePhase.READY;
    el.screenPause.hidden = phase !== GamePhase.PAUSED;
    el.screenGameOver.hidden = phase !== GamePhase.GAME_OVER;

    const hudVisible = phase === GamePhase.PLAYING || phase === GamePhase.PAUSED || phase === GamePhase.READY;
    el.hud.hidden = !hudVisible;

    const inGame = phase === GamePhase.PLAYING || phase === GamePhase.PAUSED || phase === GamePhase.READY;
    el.dpad.hidden = !(this.isTouch && inGame);

    if (phase === GamePhase.MENU) {
      el.menuHigh.textContent = pad(this.storage.getHighScore());
      this._focusLater(el.soundBtn);
    } else if (phase === GamePhase.PAUSED) {
      this._focusLater($('btn-resume'));
    } else if (phase === GamePhase.GAME_OVER) {
      this._focusLater($('btn-again'));
    }
  }

  /** Focus after the overlay finishes showing so browsers accept it. */
  _focusLater(el) {
    requestAnimationFrame(() => requestAnimationFrame(() => el.focus({ preventScroll: true })));
  }

  /* ---------------- HUD / Countdown / Results ---------------- */

  updateHUD(snapshot) {
    this.el.hudScore.textContent = pad(snapshot.score);
    this.el.hudHigh.textContent = pad(snapshot.highScore);
  }

  showCountdown(value) {
    const isGo = value === 'GO';
    this.el.countdown.textContent = isGo ? 'GO!' : String(value);
    this.el.countdown.classList.toggle('countdown--go', isGo);
    for (const a of this.el.countdown.getAnimations()) a.cancel();
    this.el.countdown.animate(
      [
        { transform: 'scale(2.4)', opacity: 0 },
        { transform: 'scale(1)', opacity: 1, offset: 0.2 },
        { transform: 'scale(1)', opacity: 1, offset: 0.78 },
        { transform: 'scale(0.7)', opacity: 0 },
      ],
      { duration: isGo ? 640 : 820, easing: 'cubic-bezier(0.22,1,0.36,1)' }
    );
  }

  showGameOver({ score, highScore, newHighScore }) {
    this.el.finalScore.textContent = String(score);
    this.el.finalHigh.textContent = String(highScore);
    this.el.newHigh.hidden = !newHighScore;
  }
}
