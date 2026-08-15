import { Game } from './game/Game.js';
import { GamePhase } from './core/GameState.js';
import { BOARD_COLS, BOARD_ROWS } from './core/constants.js';
import { Storage } from './storage/Storage.js';
import { AudioManager } from './audio/AudioManager.js';
import { InputManager } from './input/InputManager.js';
import { Renderer } from './render/Renderer.js';
import { UI } from './ui/UI.js';

/* ---------------- Fatal error boundary (User Flow #19) ----------------
 * Works even if boot itself fails: it touches raw DOM only, never the
 * game/ui/renderer instances, and it's registered before anything else
 * that could throw.
 */
let fatalErrorShown = false;

function showFatalError(err) {
  if (fatalErrorShown) return;
  fatalErrorShown = true;
  console.error('Modern Snake fatal error:', err);
  try {
    document.querySelectorAll('.screen').forEach((el) => {
      el.hidden = true;
    });
    const hud = document.querySelector('.hud');
    if (hud) hud.hidden = true;
    const dpad = document.getElementById('dpad');
    if (dpad) dpad.hidden = true;
    const errorScreen = document.getElementById('screen-error');
    if (errorScreen) errorScreen.hidden = false;
  } catch {
    /* DOM itself is unusable; nothing more we can do */
  }
}

window.addEventListener('error', (e) => showFatalError(e.error || e.message));
window.addEventListener('unhandledrejection', (e) => showFatalError(e.reason));

const errorRetryBtn = document.getElementById('btn-error-retry');
if (errorRetryBtn) errorRetryBtn.addEventListener('click', () => location.reload());

try {

const canvas = document.getElementById('board');

const storage = new Storage();
const audio = new AudioManager();
const game = new Game({ cols: BOARD_COLS, rows: BOARD_ROWS, storage });
const renderer = new Renderer(canvas, { cols: BOARD_COLS, rows: BOARD_ROWS });
const ui = new UI({
  storage,
  audio,
  onAction: (action, payload) => handleAction(action, payload),
});

/* ---------------- Actions (from UI / InputManager) ---------------- */

function handleAction(action, payload) {
  switch (action) {
    case 'play':
      if (game.state.phase === GamePhase.PAUSED) return;
      audio.click();
      game.startGame();
      break;
    case 'pause':
      audio.pause();
      game.pause();
      break;
    case 'resume':
      audio.resume();
      game.resume();
      break;
    case 'restart':
      audio.click();
      game.startGame();
      break;
    case 'menu':
      audio.click();
      game.goToMenu();
      break;
    case 'direction':
      game.queueDirection(payload);
      break;
    case 'soundToggle':
      audio.click();
      break;
    case 'reducedMotionToggle':
      renderer.setReducedMotion(payload);
      break;
  }
}

/* ---------------- Game events -> audio / juice ---------------- */

game.on((type, data) => {
  switch (type) {
    case 'state':
      ui.showScreen(data.phase);
      ui.updateHUD(game.snapshot);
      if (data.phase === GamePhase.GAME_OVER) renderer.reset();
      if (data.phase === GamePhase.MENU || data.phase === GamePhase.READY) renderer.reset();
      break;
    case 'ready':
      ui.showCountdown(data.value);
      if (data.value === 'GO') audio.go();
      else audio.count();
      break;
    case 'eat': {
      audio.eat();
      const head = data.head;
      renderer.burst(head.x, head.y);
      renderer.scorePopup(head.x, head.y, `+${1}`);
      ui.updateHUD(game.snapshot);
      break;
    }
    case 'gameover': {
      audio.gameOver();
      if (data.newHighScore) {
        setTimeout(() => audio.newHigh(), 500);
      }
      renderer.startShake(6, 420);
      renderer.deathFlash = 620;
      ui.showGameOver(data);
      ui.showScreen(GamePhase.GAME_OVER);
      ui.updateHUD(game.snapshot);
      break;
    }
  }
});

/* ---------------- Keyboard input ---------------- */

const input = new InputManager({
  onDirection: (dir) => {
    audio.unlock();
    handleAction('direction', dir);
  },
  onPause: () => {
    audio.unlock();
    if (game.state.phase === GamePhase.PLAYING) handleAction('pause');
    else if (game.state.phase === GamePhase.PAUSED) handleAction('resume');
    else if (game.state.phase === GamePhase.MENU) handleAction('play');
  },
  onConfirm: () => {
    audio.unlock();
    if (game.state.phase === GamePhase.PAUSED) handleAction('resume');
    else if (game.state.phase === GamePhase.GAME_OVER) handleAction('play');
    else if (game.state.phase === GamePhase.MENU) handleAction('play');
  },
});
input.attach();

/* Unlock audio on the very first interaction of any kind. */
const unlockAudioOnce = () => {
  audio.unlock();
  window.removeEventListener('pointerdown', unlockAudioOnce);
  window.removeEventListener('keydown', unlockAudioOnce);
};
window.addEventListener('pointerdown', unlockAudioOnce);
window.addEventListener('keydown', unlockAudioOnce);

/* ---------------- Main loop ---------------- */

let lastTime = performance.now();
let lastScore = -1;
let lastHigh = -1;

function frame(now) {
  if (fatalErrorShown) return;
  const dt = Math.min(50, now - lastTime);
  lastTime = now;

  game.update(dt);

  const snap = game.snapshot;
  const progress =
    game.state.phase === GamePhase.PLAYING
      ? Math.min(1, Math.max(0, game.timer / Math.max(1, game.interval)))
      : 1;

  renderer.render(snap, progress, dt);

  if (snap.score !== lastScore || snap.highScore !== lastHigh) {
    lastScore = snap.score;
    lastHigh = snap.highScore;
    ui.updateHUD(snap);
  }

  requestAnimationFrame(frame);
}

/* ---------------- Responsive canvas ---------------- */

new ResizeObserver(() => renderer.resize()).observe(document.getElementById('board-shell'));

/* Auto-pause when the tab is hidden (avoids a runaway snake). */
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state.phase === GamePhase.PLAYING) {
    game.pause();
  }
});

/* ---------------- Boot ---------------- */

ui.init();
renderer.render(
  {
    phase: GamePhase.MENU,
    score: 0,
    highScore: storage.getHighScore(),
    snake: [],
    food: null,
  },
  1,
  0
);
requestAnimationFrame(frame);

/* QA hook — only exposed when the page is loaded with ?qa in the URL. */
if (new URLSearchParams(location.search).has('qa')) {
  window.__snake = {
    game,
    audio,
    ui,
    storage,
    renderer,
    actions: handleAction,
  };
}

} catch (err) {
  showFatalError(err);
}
