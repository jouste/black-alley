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
| `cards/ba_card_*.png` | Card art (164x230): candle, coin, dagger, death, envelope, guard, omen, sneak. `ba_card_slot.png` (126x196) is the empty hand-slot frame. |
| `screens/title-screen.png` | Title art (1083x698) with "Black Alley" and the "new game" and "continue" buttons already painted in. |
| `screens/button_recruit-move.png` | Move button art (175x71) drawn over the draw, destroy, match, and score buttons. Labels are temporary text drawn on top. Hover brightens and press darkens (`moveHover`, `movePressed`). |
| `screens/button-back.png` | Small back button art (72x71) drawn in the top-left corner of every section screen (`BACK`). Hover brightens and press darkens. |
| `screens/moves_on.png`, `screens/moves_off.png` | Move icon art (65x67) for a remaining move and a spent move. Drawn in the Recruit moves area. |
| `screens/coin_art.png` | Coin counter art (199x94): a coin and the "Coin:" label. Drawn at the top-right of the black HUD strip on hub and section screens. |
| `screens/button-plus.png` | Plus button art (72x71) for refilling moves on the Recruit screen. |
| `screens/main-screen.png` | Main hub art (1091x706) with four panels: Recruit, Roster, Scheme, Stalk. |
| `screens/roster_screen.png` | Roster screen art (1872x1216), drawn stretched to the 1091x706 frame. Three card-back frames on the left and green hand bars on the right. |
| `screens/scheme-screen.png` | Scheme screen art (1872x1216), drawn stretched to the 1091x706 frame. Top-left list of three cut throat boxes and six card-shaped slots on the alleyway map (coordinates in `SCHEME_SLOTS`). |
| `screens/cut_throat02.png` | Figure (164x230) drawn over a roster card back once a recruit is added. |
| `screens/recruit-screen01.png` | Recruit screen art (1091x706). Name, hands, moves, and hand-slot text are painted over at runtime. |
| `README.md` | Short description and local run command. |
| `.github/workflows/pages.yml` | GitHub Pages deploy workflow. |
| `.github/copilot-instructions.md` | Tells Copilot chats to read and update this file. |

## How the game works (current state)

- `game.js` gets the canvas and its 2D context. Images are loaded up front.
- Screens are tracked in `screen`: `'title'`, `'intro'`, `'main'`, or `'section'`.
- Each screen has its own art size. `layout()` fits the title art centered in the window. For every other screen it fits the hub art plus the `HUD_H` strip, top-aligned, and sets `scale`, `offsetX`, and `offsetY`. It runs every frame and before each pointer event.
- Hit areas are in the art's pixel space, not screen pixels. To move a button or panel, change its coordinates in `game.js`.
- Title (`titleButtons`):
  - "new game" (693, 350, 242x102) calls `startIntro()`.
  - "continue" (693, 474, 242x108) logs `continue`. It's a placeholder.
- Intro (`screen = 'intro'`, `drawIntro`): the title fades to black over `INTRO_FADE_MS`. Then 4 `screens/moves_on.png` icons (`INTRO_ICON`, native size) appear one at a time in the center every `INTRO_COIN_MS`. After a hold, the screen switches to `'main'` with `coins = START_COINS` (4) and fades in from black (`fadeOutStart`). Clicks are ignored during the intro.
- Coin counter (`drawCoinCounter`): a black strip `HUD_H` (75) px tall across the top of the screen on the hub and section screens. The art is drawn below it (translated by `HUD_H * scale`), so the strip covers nothing. The strip holds `screens/coin_art.png` (199x94, "coin + Coin:") at `COIN_HUD_SCALE` (0.6) at the top-right, with the number (`coins`) drawn to its left.
- The hub and section screens fill the area beside the art with `#213a34`. The title and intro keep their own backgrounds.
- Main hub (`sections`, art 1091x706):
  - Recruit (10, 8, 345x540), Roster (10, 556, 345x138), Scheme (362, 8, 371x687), Stalk (740, 8, 345x687). Recruit stops above Roster so the two do not overlap.
  - Hover: `hover` is set on pointer move. The panel is overlaid with `rgba(255,255,255,0.2)`.
  - Press: `pressed` is set on pointer down. The panel is overlaid with `rgba(0,0,0,0.55)`.
  - Release on the same panel opens `'section'` with `openSection` set to that section.
- Section screen: a placeholder that shows the section name and the shared back button (`BACK`, 20, 20, 52x52, art `screens/button-back.png`) that returns to `'main'`. Used by Scheme, Stalk, Roster, and Recruit. Roster has its own draw (`drawRoster`): one row per entry in `roster` (reset by `startIntro`), each led by `screens/cut_throat0N.png` (164x230) followed by that recruit's hand cards. Card size shrinks as rows are added so all rows fit. Each entry is `{cards, equipped}`; clicking a hand card toggles it in `equipped` (max `slots` per row, gold highlight). Clicking the lead card cycles the figure 01→02→03→01 (art cut_throat01/02/03, `CUT_THROAT_IMGS`) and sets `slots` to figure + 1; equipped cards above the new slot count are unequipped, the rest stay. Rows start as cut_throat02 (2 slots). Hit rects are rebuilt each frame in `rosterHits`. Hover brightens and press darkens (`backHover`, `backPressed`).
  - Clear button (`ROSTER_CLEAR_BTN`, 912, 660, 140x38, same move button art and style as Recruit, label "clear") empties the whole roster (`roster.length = 0`). Hover and press use `rosterClearHover` and `rosterClearPressed`.
- Scheme screen (`drawScheme`, art `scheme-screen.png`): rostered cut throats not yet installed are listed at the top left (`SCHEME_FIG`, up to 3) with their equipped cards beside them (`SCHEME_CARD`). Drag a figure onto an empty card-shaped slot (`SCHEME_SLOTS`) to install it (`scheme[i]` holds the roster entry); press an installed figure to lift it again. Dropping anywhere else returns it to the list. Hovering an installed figure shows its equipped cards in a popup (`drawSchemePopup`). `startIntro` and Roster Clear reset `scheme`. Drag state is `schemeDrag`, hover is `schemeHover`.

  - Entering it calls `startRecruit()`: rebuilds the full deck from `CARD_NAMES`, shuffles it (`shuffle`), clears the hand (the hand starts empty), resets `coinCostUsed`, and refills moves to `movesMax`.
  - Coin cost button (`COIN_COST_BTN`, 31, 365, 40x40, art `screens/button_coin_cost.png`; locked art `screens/button_coin_cost_stop.png`). Press calls `useCoinCost()`: if `coins` > 0 and not yet used, it spends one coin and deals `COIN_DEAL` (4) cards through `fillHand`. It then switches to the stop art and stays locked until `startRecruit()` runs again.
  - The "HAND" label is baked into `recruit-screen01.png` at the old spot. `drawRecruit` covers it with two `shade()` patches and redraws it with `artText` at `HAND_LABEL` (124, 392).
  - Name box (`NAME_BOX`) shows `recruit.name`. Hands box (`HANDS_BOX`) shows `recruit.hands`. The art is repainted with `shade()` first to cover the baked-in text.
  - Moves: four move icons drawn in the moves area (`MOVE_ON_IMG` = `screens/moves_on.png` for a remaining move, `MOVE_OFF_IMG` = `screens/moves_off.png` for a spent one; 65x67 art, drawn at native size). `recruit.movesLeft` sets which shows. `MOVE_BUTTONS` are the clickable action regions. The player starts with 4 moves (`movesMax`). Each click calls `useMove(name)`, which spends one move.
    - Plus button (`PLUS_BTN`, 544, 44, 52x52, art `screens/button-plus.png`) sits left of the "moves" text. Press sets `movesLeft` back to `movesMax`, adds one to `recruit.hands`, and spends no move. Hover brightens and press darkens (`plusHover`, `plusPressed`).
    - Recruit button (`RECRUIT_BTN`, 912, 660, 140x38) sits in the bottom-right strip under the hand slots. It uses the move button art (`button_recruit-move.png`) with a temporary label, and hover and press shading (`recruitBtnHover`, `recruitBtnPressed`). Pressing it calls `recruitHand()`, which copies the current hand (`{ name, mult }` per card) into `roster` as a new row. An empty hand adds nothing. The hand itself is left unchanged.
    - `draw` deals one card from the deck, up to `HAND_MAX` (6), one card after `DEAL_DELAY_MS` (350 ms). It does nothing, and spends no move, when the hand is full or another deal is still running (`activeDeals`).
    - `match` needs exactly two selected cards of the same kind. It merges them into one card (`matchSelected`) whose `mult` is the sum of both (a plain card has `mult` 1). The `mult` value is stored but not shown on the card. The hand closes up to one fewer slot. An invalid selection spends no move.
    - `destroy` works like `match`: select exactly two cards, then press `destroy`. It removes them (`destroySelected`) and spends the move. With fewer or more than two selected, nothing happens and no move is spent. There are no confirm or cancel buttons.
    - `score` opens a popup (`drawScoreOverlay`, `recruit.scoreOpen`) and spends a move each time (it can be repeated while moves remain). It totals the symbols in the hand per card kind (`countHandSymbols`; a card has 1 symbol, or 2 or 3 once matched) and adds them to `recruit.scoreTotals`, a running total that resets in `startRecruit`. One row per kind: the `xN` count, then the kind's icon repeated N times. Symbols from earlier scores (`recruit.scorePrev`) show instantly; only the new ones type out, one item every 120 ms. Icons are cropped from the base card art (`drawSymbolIcon`). `close` (`DECK_CLOSE`) dismisses it.
  - Deck (`DECK_RECT`): opens an overlay (`drawDeckOverlay`) showing the remaining cards as card images in a 7-per-row grid. `close` (`DECK_CLOSE`) closes it.
  - Hand cards are drawn rotated by a random angle of up to `CARD_TILT_DEG` (3°) either way, fixed when the card is made (`makeCard`). The empty slot frames stay straight.
  - Clicking a hand card toggles it in `recruit.selected` (a Set of slot indexes). Selected cards get a `rgba(255,255,255,0.3)` overlay to look brighter.
  - Back button is the shared `BACK` (20, 20, 52x52) in the top-left corner, with the same hover and press shading. It returns to `'main'`.
  - Title button (`TITLE_BTN`, 140x38, same move button art as Recruit, label "title") sits in the top-left of the black strip on the hub and every section screen. It is drawn in `drawCoinCounter()` in screen pixels and sets `screen = 'title'` on release. Its y is negative in art space because `toArt` measures from the art top. Hover and press use `titleBtnHover` and `titleBtnPressed`.
  - Deck contents come from `DECK_COUNTS` (7 dagger, 6 guard, 5 candle, 7 sneak, 1 envelope; 26 cards). Omen (crow) and death (skull) are removed from the deck for now; their art files stay. Coin is removed from the deck and kept for a possible separate currency. Each card key maps to `cards/ba_card_<key>.png` (164x230).
  - Each card has a `matches` count (starts at 0) that limits merges: a merge sets the kept card's count to the higher of the two plus one, and is refused when either card already has 3 (`MAX_MATCHES`). Art is chosen by `mult` in `drawRecruit`: `MATCHED_IMGS[name][2]` (`cards/ba_card_<key>2.png`) at mult 2, `[3]` (`cards/ba_card_<key>3.png`) at mult 3 or more. Keys with no matched files (death, envelope) keep the normal art.

- Hand cards are objects `{ name, mult }`; the deck holds plain name strings.
- Game state for the Recruit screen lives in the `recruit` object in `game.js`. Nothing is saved between page loads.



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
- Added the Roster panel to the main hub (bottom-left, below Recruit) and shortened Recruit's hit area to make room. Roster behaves like the other sections and opens a placeholder. Uncommitted at time of writing.
- Added `screens/main-screen.png` hub with Recruit, Scheme, and Stalk panels (hover brightens, press darkens, click opens a placeholder section screen with back). "new game" now opens the hub. Uncommitted at time of writing.
- Added the card images in `cards/` and sized the hand slots to match (164x230). Moved the Recruit back button above the 6th slot. Set the deck to 13 cards (3 dagger, 2 guard, 2 candle, 3 coin, 2 omen, 1 death). Verified in browser with no JS errors. Uncommitted at time of writing.
- Recruit: added a card-tilt, a 350 ms deal delay on every deal, a shuffled opening deal, coin refill after the last move, slot art at 80% size, an envelope, 3 sneak cards (17-card deck), and matched art (`MATCHED_IMGS`) for merged cards. Verified in browser with no JS errors. Uncommitted at time of writing.
- Recruit: replaced the move circles with `screens/moves_on.png` (remaining) and `screens/moves_off.png` (spent). Uncommitted at time of writing.
- Removed coin from the Recruit deck and from `MATCHED_IMGS`. Coin art stays in `cards/` for a possible separate currency. Uncommitted at time of writing.
- Raised the Recruit deck to 26 cards: +2 each of dagger, guard, candle, omen, death, and sneak. Envelope stays at 1. Uncommitted at time of writing.
- Added a coin counter (`screens/coin_art.png`) and an intro after "new game": title fades to black, 4 coins appear one at a time, then the hub fades in with 4 coins. Uncommitted at time of writing.
- Moved the coin counter into a 150 px black strip at the top of the hub, intro, and section screens. Hub and section art now sits below the strip (`layout()` fits art plus `HUD_H`, top-aligned). Uncommitted at time of writing.
- Halved the black strip to 75 px (coin art scaled to 0.6). Filled the sides beside the hub and section art with `#213a34`. Uncommitted at time of writing.
- Recruit: the hand now starts empty. Added the coin cost button (`button_coin_cost.png` / `button_coin_cost_stop.png`): it spends one coin to deal 4 cards and locks until the next Recruit visit. Moved the "HAND" label right to make room. Uncommitted at time of writing.
- Recruit: added a placeholder Recruit button in the bottom-right strip, styled like the move buttons. Its behavior is not defined yet. Uncommitted at time of writing.
- Roster: uses `screens/roster_screen.png` (stretched to the shared frame) and `drawRoster()`. Pressing Recruit calls `addToRoster()`, which pushes `{ hand, slots, equipped }` into the existing `roster` array (max 3 rows, `ROSTER_BACK_Y`, `ROSTER_BAR_Y`). `drawRoster()` draws `cut_throat02` over each card back and rebuilds `rosterHits`. Clicking a figure cycles `cut_throat01`-`03` (`CUT_THROAT_IMGS`, `e.figure`) and sets `slots` to figure + 1. Equipped cards above the new slot count are unequipped. Clicking a hand card toggles `equipped` up to `slots`. Rows start as `cut_throat02` (2 slots). Roster state is not saved between page loads. Uncommitted at time of writing.
- Roster: added a Clear button (`ROSTER_CLEAR_BTN`, bottom right, same style as Recruit) that empties the roster. Figure cycling now keeps equipped cards that still fit instead of clearing the row. Uncommitted at time of writing.
- Scheme: added the scheme screen. Rostered cut throats drag from the top-left list onto six card-shaped slots, and hovering an installed one shows its equipped cards. Slot and list coordinates were measured from `scheme-screen.png`. Verified in browser with no JS errors. Uncommitted at time of writing.
- Deck: removed omen (crow) and death (skull) and added 2 dagger, 2 guard (shield), 2 sneak (mouse), and 1 candle. Deck is now 7 dagger, 6 guard, 5 candle, 7 sneak, 1 envelope (26 cards). Uncommitted at time of writing. in the top-left of the black strip on the hub and every section screen, styled like Recruit. Clicking it returns to the title screen. Verified in browser with no JS errors. Uncommitted at time of writing.

