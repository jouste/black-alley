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
| `game.js` | Game loop, screen state, and all input. Sizes the canvas, draws the current screen's art, and handles hover, press, and click. |
| `screens/title-screen.png` | Title art (1083x698) with "Black Alley" and the "new game" and "continue" buttons already painted in. |
| `screens/main-screen.png` | Main hub art (1091x706) with three panels: Recruit, Scheme, Stalk. |
| `README.md` | Short description and local run command. |
| `.github/workflows/pages.yml` | GitHub Pages deploy workflow. |
| `.github/copilot-instructions.md` | Tells Copilot chats to read and update this file. |

## How the game works (current state)

- `game.js` gets the canvas and its 2D context. Images are loaded up front.
- Screens are tracked in `screen`: `'title'`, `'main'`, or `'section'`.
- Each screen has its own art size. `layout()` letterboxes the current art to the window and sets `scale`, `offsetX`, and `offsetY`. It runs every frame and before each pointer event.
- Hit areas are in the art's pixel space, not screen pixels. To move a button or panel, change its coordinates in `game.js`.
- Title (`titleButtons`):
  - "new game" (693, 350, 242x102) goes to `'main'`.
  - "continue" (693, 474, 242x108) logs `continue`. It's a placeholder.
- Main hub (`sections`, art 1091x706):
  - Recruit (10, 8, 345x687), Scheme (362, 8, 371x687), Stalk (740, 8, 345x687).
  - Hover: `hover` is set on pointer move. The panel is overlaid with `rgba(255,255,255,0.2)`.
  - Press: `pressed` is set on pointer down. The panel is overlaid with `rgba(0,0,0,0.55)`.
  - Release on the same panel opens `'section'` with `openSection` set to that section.
- Section screen: a placeholder that shows the section name and a `back` button (`BACK`, 30, 30, 140x56) that returns to `'main'`. There is no section content yet.
- There is no gameplay or game state yet.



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
- Replaced the text title with `screens/title-screen.png` and added clickable "new game" and "continue" buttons (placeholders). Uncommitted at time of writing.
- Added `screens/main-screen.png` hub with Recruit, Scheme, and Stalk panels (hover brightens, press darkens, click opens a placeholder section screen with back). "new game" now opens the hub. Uncommitted at time of writing.
