# Modern Snake

A neon arcade re-imagining of the classic Snake game — vanilla JS, Canvas 2D, zero dependencies.

See [`docs/PRD.md`](docs/PRD.md) and [`docs/USER_FLOW.md`](docs/USER_FLOW.md) for the product spec this game is built against.

## Run it

```bash
npm run dev
HOST=0.0.0.0 npm run dev
```

Then open [http://127.0.0.1:5173](http://127.0.0.1:5173). `server.mjs` is a plain static file server (no build step, no bundler).

## Test

```bash
npm test          # run the unit test suite once
npm run test:watch
```

## Visual / browser QA

```bash
npm run dev              # in one terminal
npm run qa:screenshot    # in another — drives headless Chrome via CDP
```

Requires Chrome installed at the path hard-coded in `scripts/qa.mjs`. Produces screenshots in `qa/` and a pass/fail console report (menu, gameplay, game over, pause, mobile viewport, mobile swipe).

Loading the game with `?qa` in the URL (e.g. `http://127.0.0.1:5173/?qa`) exposes `window.__snake` (game/audio/ui/storage/renderer instances) for scripted inspection.

## Project layout

```text
src/
├── core/       constants, GameState (state machine)
├── game/       Game (loop/rules), Snake, Food, Collision, Difficulty — DOM-free, unit-testable
├── render/     Renderer — Canvas 2D drawing + particle/juice effects
├── input/      InputManager — keyboard + touch swipe
├── audio/      AudioManager — procedural Web Audio sound effects
├── storage/    Storage — localStorage wrapper with in-memory fallback
├── ui/         UI — DOM screens (menu/settings/ready/pause/game over) and HUD
└── main.js     wires everything together + the render loop
```

Core gameplay logic (`game/`, `core/`) has no DOM dependency and is covered by `tests/`.
