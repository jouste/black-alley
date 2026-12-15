# Black Alley: project memory

This file is the running record of how the project is set up and how it works.
Read it at the start of every session. Update it whenever setup, structure, or behavior changes.

## Overview

- Web game for PC and mobile.
- Plain HTML, CSS, and JavaScript with a `<canvas>` element. No framework.
- Hosted on GitHub Pages from the `main` branch.
- Repo: `jouste/black-alley`.

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | Page shell. Contains a `<canvas id="game">`, links `style.css`, and loads `game.js`. |
| `style.css` | Makes the body and canvas full-screen, with a dark background and no scrolling or touch gestures. |
| `game.js` | Game loop. Sizes the canvas to the window and redraws every frame. |
| `README.md` | Short description and local run command. |
| `.github/workflows/pages.yml` | GitHub Pages deploy workflow. |
| `.github/copilot-instructions.md` | Tells Copilot chats to read and update this file. |

## How the game works (current state)

- `game.js` gets the canvas and its 2D context.
- `resize()` sets the canvas size to `innerWidth` x `innerHeight`. It runs on load and on every `resize` event.
- `draw()` fills the background with `#0a0a0f`, draws the title "BLACK ALLEY" centered, then calls `requestAnimationFrame(draw)`.
- The title font size is `min(canvasWidth / 10, 64)` px, monospace.
- There is no input handling, game state, or logic yet. The current build is a title screen only.

## Setup and running

- No dependencies, build step, or package manager.
- Run locally from the repo root with `python3 -m http.server` (from `README.md`), then open `http://localhost:8000`.
  - On Windows, `python3` may not exist. Try `python -m http.server` instead. This has not been verified on this machine yet.
- Tests: none. No test runner or lint config exists.

## Deployment

- `.github/workflows/pages.yml` runs on push to `main` and on manual dispatch.
- It uploads the entire repo root (`path: .`) as the Pages artifact and deploys it.
- Consequence: every file committed to the repo, including this memory file, is publicly served by Pages.
- Permissions: `contents: read`, `pages: write`, `id-token: write`.
- Concurrency group `pages` cancels in-progress runs.

## Conventions

- Keep it plain: no build tools unless the project needs them.
- JS uses single-quoted strings and semicolons, as in `game.js`.
- Keep all game code in `game.js` until it grows enough to justify splitting files.

## Change log

- Initial scaffold commit (`4567d67`): title screen on canvas, Pages deploy workflow, README.
- Added this memory file and `.github/copilot-instructions.md`.
