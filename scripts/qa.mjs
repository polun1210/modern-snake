/**
 * QA harness — drives the real game in headless Chrome over the DevTools
 * Protocol (zero dependencies; uses Node's built-in fetch + WebSocket).
 *
 *   node scripts/qa.mjs
 *
 * Assumes `npm run dev` is already serving the game on :5173.
 * Output: ./qa/*.png screenshots + a console report.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = 'http://127.0.0.1:5173/';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;
const OUT = join(process.cwd(), 'qa');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- Minimal CDP client ---------------- */

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async open() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => this._onMessage(ev.data));
  }

  _onMessage(data) {
    const msg = JSON.parse(data);
    if (msg.id) {
      const p = this.pending.get(msg.id);
      if (p) {
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(JSON.stringify(msg.error)));
        else p.resolve(msg.result);
      }
    } else if (msg.method) {
      const cbs = this.listeners.get(msg.method) || [];
      cbs.forEach((cb) => cb(msg.params));
    }
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, cb) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(cb);
  }

  close() {
    this.ws.close();
  }
}

/* ---------------- Helpers ---------------- */

async function newTarget() {
  const res = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent('about:blank')}`, {
    method: 'PUT',
  });
  const t = await res.json();
  return t;
}

async function waitForChrome() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (r.ok) return;
    } catch {}
    await sleep(250);
  }
  throw new Error('Chrome did not start');
}

let shots = 0;
async function screenshot(cdp, name) {
  const res = await cdp.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, name), Buffer.from(res.data, 'base64'));
  console.log(`  [shot] ${name}`);
  shots++;
}

async function evaluate(cdp, expr) {
  const r = await cdp.send('Runtime.evaluate', {
    expression: expr,
    returnByValue: true,
    awaitPromise: true,
  });
  if (r.exceptionDetails) {
    throw new Error('eval failed: ' + JSON.stringify(r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  }
  return r.result?.value;
}

async function click(cdp, selector) {
  await evaluate(cdp, `document.querySelector(${JSON.stringify(selector)}).click()`);
}

async function pressKey(cdp, code, key) {
  await evaluate(
    cdp,
    `window.dispatchEvent(new KeyboardEvent('keydown', { code: ${JSON.stringify(code)}, key: ${JSON.stringify(key)}, bubbles: true, cancelable: true }))`
  );
}

/* ---------------- Main ---------------- */

const consoleIssues = [];
const report = [];

async function run() {
  mkdirSync(OUT, { recursive: true });
  console.log('Launching headless Chrome…');
  const chrome = spawn(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=' + PORT,
    '--user-data-dir=' + join(process.cwd(), '.qa-profile'),
    '--window-size=1280,900',
    'about:blank',
  ]);
  chrome.stdout.on('data', () => {});
  chrome.stderr.on('data', () => {});

  try {
    await waitForChrome();
    const target = await newTarget();
    const cdp = new CDP(target.webSocketDebuggerUrl);
    await cdp.open();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');

    cdp.on('Runtime.exceptionThrown', (p) => {
      consoleIssues.push(`exception: ${p.exceptionDetails.text} ${p.exceptionDetails.exception?.description || ''}`.trim());
    });
    cdp.on('Log.entryAdded', (p) => {
      if (p.entry.level === 'error') consoleIssues.push(`log: ${p.entry.text}`);
    });
    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') consoleIssues.push('console.error: ' + JSON.stringify(p.args.map((a) => a.value)));
    });

    const navigate = async (url) => {
      await cdp.send('Page.navigate', { url });
      await sleep(700);
    };

    /* ---- 1. Main menu ---- */
    console.log('\n[1] Main menu');
    await navigate(BASE + '?qa');
    report.push(
      `menu visible: ${await evaluate(cdp, `!document.getElementById('screen-menu').hidden`)}`,
      `play button present: ${await evaluate(cdp, `!!document.getElementById('btn-play')`)}`,
      `body overflow-x: ${await evaluate(cdp, `document.documentElement.scrollWidth <= window.innerWidth`)}`
    );
    await screenshot(cdp, '01-menu.png');

    /* ---- 2. Start + eat food ---- */
    console.log('\n[2] Start game, eat food');
    await click(cdp, '#btn-play');
    report.push(
      `phase after play click: ${await evaluate(cdp, `window.__snake.game.state.phase`)}`,
      `countdown element: ${await evaluate(cdp, `document.getElementById('countdown').textContent`)}`
    );
    await sleep(3300); // countdown (3.2s)
    report.push(`phase during play: ${await evaluate(cdp, `window.__snake.game.state.phase`)}`);
    // Place food directly in front of the head so the browser run eats deterministically.
    await evaluate(
      cdp,
      `(() => { const g = window.__snake.game; const h = g.snake.head; g.food = { x: h.x + 1, y: h.y }; return true; })()`
    );
    await sleep(500); // a couple of ticks
    report.push(
      `score after eating: ${await evaluate(cdp, `document.getElementById('hud-score').textContent`)}`,
      `snake length after eating: ${await evaluate(cdp, `window.__snake.game.snake.length`)}`
    );
    await screenshot(cdp, '02-playing.png');

    /* ---- 3. Wall death -> Game Over ---- */
    console.log('\n[3] Steer into the wall -> Game Over');
    await evaluate(cdp, `window.__snake.game.interval = 60`);
    await pressKey(cdp, 'ArrowUp', 'ArrowUp');
    await sleep(1800);
    report.push(
      `phase after death: ${await evaluate(cdp, `window.__snake.game.state.phase`)}`,
      `game over banner: ${await evaluate(cdp, `document.getElementById('gameover-banner').textContent`)}`,
      `final score: ${await evaluate(cdp, `document.getElementById('final-score').textContent`)}`,
      `new high badge visible: ${await evaluate(cdp, `!document.getElementById('new-high').hidden`)}`
    );
    await screenshot(cdp, '03-gameover.png');

    /* ---- 4. Play Again -> pause ---- */
    console.log('\n[4] Play again, then pause');
    await click(cdp, '#btn-again');
    await sleep(3400);
    report.push(`phase before pause: ${await evaluate(cdp, `window.__snake.game.state.phase`)}`);
    await click(cdp, '#btn-pause');
    await sleep(200);
    report.push(
      `phase after pause: ${await evaluate(cdp, `window.__snake.game.state.phase`)}`,
      `pause screen visible: ${await evaluate(cdp, `!document.getElementById('screen-pause').hidden`)}`
    );
    await screenshot(cdp, '04-pause.png');
    await click(cdp, '#btn-resume');
    await sleep(200);
    report.push(`phase after resume: ${await evaluate(cdp, `window.__snake.game.state.phase`)}`);

    /* ---- 5. High score persistence across reload ---- */
    console.log('\n[5] Reload and check persisted high score');
    await navigate(BASE + '?qa');
    report.push(
      `menu high score after reload: ${await evaluate(cdp, `document.getElementById('menu-high').textContent`)}`,
      `stored value: ${await evaluate(cdp, `localStorage.getItem('modern-snake:high-score')`)}`
    );

    /* ---- 6. Mobile viewport ---- */
    console.log('\n[6] Mobile viewport');
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await navigate(BASE + '?qa');
    await sleep(600);
    report.push(
      `mobile body overflow-x: ${await evaluate(cdp, `document.documentElement.scrollWidth <= window.innerWidth`)}`,
      `mobile dpad visible: ${await evaluate(cdp, `!document.getElementById('dpad').hidden`)}`,
      `touch media (hover:none): ${await evaluate(cdp, `matchMedia('(hover: none)').matches`)}`,
      `touch media (pointer:coarse): ${await evaluate(cdp, `matchMedia('(pointer: coarse)').matches`)}`,
      `board fits viewport: ${await evaluate(cdp, `document.getElementById('board-shell').getBoundingClientRect().width <= window.innerWidth`)}`
    );
    await screenshot(cdp, '05-mobile.png');

    /* ---- 7. Mobile swipe to steer ---- */
    console.log('\n[7] Mobile swipe input');
    await click(cdp, '#btn-play');
    await sleep(3400);
    report.push(
      `mobile dpad visible during play: ${await evaluate(cdp, `!document.getElementById('dpad').hidden`)}`
    );
    const before = await evaluate(cdp, `window.__snake.game.snake.head.y`);
    await evaluate(
      cdp,
      `(() => { const el = document.getElementById('board'); const r = el.getBoundingClientRect(); const t = (x,y) => new Touch({identifier: 1, target: el, clientX: x, clientY: y}); const cx = r.left + r.width/2, cy = r.top + r.height/2; el.dispatchEvent(new TouchEvent('touchstart', {touches: [t(cx,cy)], changedTouches: [t(cx,cy)], bubbles: true})); el.dispatchEvent(new TouchEvent('touchend', {touches: [], changedTouches: [t(cx, cy-60)], bubbles: true})); })()`
    );
    await sleep(400);
    report.push(
      `head y after swipe-up (before=${before}): ${await evaluate(cdp, `window.__snake.game.snake.head.y`)}`
    );

    await screenshot(cdp, '06-mobile-playing.png');

    /* ---- Report ---- */
    console.log('\n==================== QA REPORT ====================');
    for (const line of report) console.log('  ' + line);
    console.log('\nConsole issues:');
    if (consoleIssues.length === 0) {
      console.log('  none ✅');
    } else {
      consoleIssues.forEach((i) => console.log('  ⚠ ' + i));
    }
    console.log(`\nScreenshots: ${shots} written to ${OUT}`);
    console.log(consoleIssues.length === 0 ? '\nRESULT: PASS' : '\nRESULT: ISSUES FOUND');

    cdp.close();
  } finally {
    chrome.kill();
  }
}

run().catch((err) => {
  console.error('QA failed:', err.message);
  process.exit(1);
});
