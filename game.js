const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function loadImage(src) {
  const img = new Image();
  img.src = src;
  return img;
}
const titleImg = loadImage('screens/title-screen.png');
const mainImg = loadImage('screens/main-screen.png');
const recruitImg = loadImage('screens/recruit-screen01.png');

// Art is drawn at its native size; all hit areas use the same pixel space.
const TITLE_W = 1083, TITLE_H = 698;
const MAIN_W = 1091, MAIN_H = 706;

// Coin counter: the art is "coin + Coin:" and the number is drawn to its left.
const COIN_ART = loadImage('screens/coin_art.png');
const COIN_ART_W = 199, COIN_ART_H = 94;
const INTRO_ICON = { w: 65, h: 67 }; // moves_on.png at native size
const START_COINS = 4;
const INTRO_FADE_MS = 800, INTRO_COIN_MS = 500, INTRO_HOLD_MS = 1000, INTRO_OUT_MS = 800;
const INTRO_END_MS = INTRO_FADE_MS + START_COINS * INTRO_COIN_MS + INTRO_HOLD_MS;
// Black strip across the top of the hub, intro, and section screens, holding the coin counter.
const HUD_H = 75;
const COIN_HUD_SCALE = 0.6; // coin art size inside the strip
let coins = 0;
// Recruited hands shown on the Roster screen, one row each. A row's cards are copies of the hand when recruit was pressed.
let roster = [];
let rosterHits = [];
let introStart = 0;    // performance.now() when the intro began
let fadeOutStart = -1; // performance.now() when the fade from black into the hub began

let scale = 1, offsetX = 0, offsetY = 0;
let screen = 'title'; // 'title' | 'intro' | 'main' | 'section'
let openSection = null;
let hover = -1, pressed = -1;

const titleButtons = [
  { x: 693, y: 350, w: 242, h: 102, onClick: startIntro },
  { x: 693, y: 474, w: 242, h: 108, onClick: () => console.log('continue') },
];
const sections = [
  { name: 'Recruit', x: 10, y: 8, w: 345, h: 540 },
  { name: 'Roster', x: 10, y: 556, w: 345, h: 138 },
  { name: 'Scheme', x: 362, y: 8, w: 371, h: 687 },
  { name: 'Stalk', x: 740, y: 8, w: 345, h: 687 },
];
// Small back button in the top-left corner, shared by every section screen.
const BACK = { x: 20, y: 20, w: 52, h: 52 };
const BACK_IMG = loadImage('screens/button-back.png');

// Recruit screen layout, in art pixels.
const DECK_RECT = { x: 22, y: 110, w: 150, h: 215 };
const DECK_PANEL = { x: 120, y: 80, w: 850, h: 500 };
const DECK_CLOSE = { x: 405, y: 500, w: 140, h: 44 };
const NAME_BOX = { x: 256, y: 39, w: 212, h: 62 };
const HANDS_BOX = { x: 440, y: 240, w: 108, h: 94 };
const MOVES_AREA = { x: 780, y: 40, w: 270, h: 64 };
const PLUS_BTN = { x: 544, y: 44, w: 52, h: 52 };
const PLUS_IMG = loadImage('screens/button-plus.png');
const MOVE_IMG = loadImage('screens/button_recruit-move.png');
const MOVE_ON_IMG = loadImage('screens/moves_on.png');
const MOVE_OFF_IMG = loadImage('screens/moves_off.png');
// Hover and press state for the plus button, which refills moves.
let plusHover = false, plusPressed = false;
let moveHover = -1, movePressed = -1;
let backHover = false, backPressed = false;
const MOVE_BUTTONS = [
  { name: 'draw', x: 652, y: 122, w: 148, h: 62 },
  { name: 'destroy', x: 822, y: 122, w: 146, h: 62 },
  { name: 'match', x: 652, y: 195, w: 148, h: 62 },
  { name: 'score', x: 822, y: 195, w: 146, h: 62 },
];
// Recruit button in the bottom-right strip below the hand slots. Behavior is not defined yet (placeholder).
const RECRUIT_BTN = { x: 912, y: 660, w: 140, h: 38 };
let recruitBtnHover = false, recruitBtnPressed = false;
// Title button sits in the top-left of the black strip on every non-title screen. y is negative because toArt measures from the art top.
const TITLE_BTN = { x: 16, y: 18.5 - HUD_H, w: 140, h: 38 };
let titleBtnHover = false, titleBtnPressed = false;
const HAND_AREA = { x: 184, y: 424, w: 668, h: 232 };
const HAND_MAX = 6, COIN_DEAL = 4;
// Coin cost button: spends one coin to deal COIN_DEAL cards. Locked until the Recruit screen is re-entered.
const COIN_COST_BTN = { x: 31, y: 365, w: 40, h: 40 };
const COIN_COST_IMG = loadImage('screens/button_coin_cost.png');
const COIN_COST_STOP_IMG = loadImage('screens/button_coin_cost_stop.png');
// The "HAND" label is baked into recruit-screen01.png at the old spot; it is covered and redrawn here.
const HAND_LABEL = { x: 124, y: 392 };
const DEAL_DELAY_MS = 350;
const CARD_TILT_DEG = 3;
const HAND_SLOTS = Array.from({ length: HAND_MAX }, (_, i) => ({ x: 28 + i * 174, y: 425, w: 164, h: 230 }));
const PANEL = '#3f5b54', CARD = '#51756c', INK = '#0a0a0f';
const DECK_COUNTS = { dagger: 5, guard: 4, candle: 4, omen: 4, death: 3, envelope: 1, sneak: 5 };
const CARD_NAMES = Object.entries(DECK_COUNTS).flatMap(([name, n]) => Array(n).fill(name));
const CARD_IMGS = Object.fromEntries(Object.keys(DECK_COUNTS).map(k => [k, loadImage(`cards/ba_card_${k}.png`)]));
// Matched-card art by match stage: 2 = matched once or twice, 3 = matched the third time.
// Death and envelope have no matched version.
const MAX_MATCHES = 3;
const MATCHED_IMGS = Object.fromEntries(['candle', 'dagger', 'guard', 'omen', 'sneak'].map(k => [k, {
  2: loadImage(`cards/ba_card_${k}2.png`),
  3: loadImage(`cards/ba_card_${k}3.png`),
}]));
const CUT_THROAT_IMGS = [1, 2, 3].map(n => loadImage(`screens/cut_throat0${n}.png`));
const SLOT_IMG = loadImage('cards/ba_card_slot.png');
// Roster art is 1872x1216; it is drawn at the shared MAIN_W x MAIN_H frame, so these coordinates are in that space.
const ROSTER_IMG = loadImage('screens/roster_screen.png');
const ROSTER_SLOT_COUNT = 3;
const ROSTER_BACK_Y = [46, 255, 465], ROSTER_BAR_Y = [45, 261, 476];
const ROSTER_BACK = { x: 46, w: 128, h: 191 };
const ROSTER_BAR = { x: 178, w: 815, h: 184 };
const ROSTER_CARD = { w: 121, h: 170 };
// Clear empties every roster row. Same style as the Recruit button.
const ROSTER_CLEAR_BTN = { x: 912, y: 660, w: 140, h: 38 };
let rosterClearHover = false, rosterClearPressed = false;
// Scheme art is 1872x1216, drawn at the shared MAIN_W x MAIN_H frame. Slots are the card-shaped openings on the map.
// Rostered cut throats not installed yet are listed at the top left; each one shows its equipped cards beside it.
const SCHEME_IMG = loadImage('screens/scheme-screen.png');
const SCHEME_SLOTS = [
  { x: 363, y: 485, w: 82, h: 124 },
  { x: 485, y: 374, w: 82, h: 124 },
  { x: 646, y: 276, w: 82, h: 124 },
  { x: 740, y: 275, w: 82, h: 124 },
  { x: 836, y: 163, w: 82, h: 124 },
  { x: 695, y: 442, w: 91, h: 136 },
];
const SCHEME_FIG = { x: 30, w: 73, h: 112 };
const SCHEME_FIG_Y = [19, 136, 253];
const SCHEME_CARD = { x: 115, w: 77, h: 108, pitch: 84 };
// scheme[i] holds the roster entry installed in SCHEME_SLOTS[i], or null.
const scheme = Array(SCHEME_SLOTS.length).fill(null);
let schemeHits = [];    // top-left figures, rebuilt each frame in drawScheme()
let schemeDrag = null;  // { entry, x, y } while a figure is dragged, in art coordinates
let schemeHover = -1;   // installed slot under the pointer

// Placeholder recruit state. Rules for moves and dealing are not defined yet.
const recruit = {
  name: 'NAME.',
  hands: 1,
  movesMax: 4,
  movesLeft: 4,
  deck: [...CARD_NAMES],
  hand: [],
  coinCostUsed: false,
  selected: new Set(),
  deckOpen: false,
  scoreOpen: false,
  scoreStart: 0,
  scoreTotals: {},
  scorePrev: {},
};

function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener('resize', resize); resize();

function layout() {
  if (screen === 'title') {
    scale = Math.min(canvas.width / TITLE_W, canvas.height / TITLE_H);
    offsetX = (canvas.width - TITLE_W * scale) / 2;
    offsetY = (canvas.height - TITLE_H * scale) / 2;
    return;
  }
  // Hub, section, and intro share one frame: the HUD strip sits at the top of the screen and the art is drawn below it.
  scale = Math.min(canvas.width / MAIN_W, canvas.height / (MAIN_H + HUD_H));
  offsetX = (canvas.width - MAIN_W * scale) / 2;
  offsetY = 0;
}

function toArt(e) {
  layout();
  const top = screen === 'title' ? 0 : HUD_H * scale;
  return { x: (e.clientX - offsetX) / scale, y: (e.clientY - offsetY - top) / scale };
}
function hit(r, p) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
function hubIndexAt(p) { return sections.findIndex(s => hit(s, p)); }
function sectionTargets() {
  if (openSection.name === 'Roster') return [BACK, ROSTER_CLEAR_BTN, ...rosterHits];
  if (openSection.name === 'Scheme') return [BACK, ...schemeHits, ...SCHEME_SLOTS.filter((_, i) => scheme[i])];
  if (openSection.name !== 'Recruit') return [BACK];
  if (recruit.deckOpen || recruit.scoreOpen) return [DECK_CLOSE];
  const coinCost = recruit.coinCostUsed || coins === 0 ? [] : [COIN_COST_BTN];
  return [BACK, DECK_RECT, PLUS_BTN, ...MOVE_BUTTONS, RECRUIT_BTN, ...coinCost, ...recruit.hand.map((_, i) => HAND_SLOTS[i])];
}
function isClickable(p) {
  if (screen === 'intro') return false;
  if (screen !== 'title' && hit(TITLE_BTN, p)) return true;
  if (screen === 'title') return titleButtons.some(b => hit(b, p));
  if (screen === 'main') return hubIndexAt(p) !== -1;
  return sectionTargets().some(r => hit(r, p));
}

canvas.addEventListener('pointermove', e => {
  const p = toArt(e);
  hover = screen === 'main' ? hubIndexAt(p) : -1;
  plusHover = screen === 'section' && openSection.name === 'Recruit' && hit(PLUS_BTN, p);
  moveHover = screen === 'section' && openSection.name === 'Recruit' ? MOVE_BUTTONS.findIndex(b => hit(b, p)) : -1;
  recruitBtnHover = screen === 'section' && openSection.name === 'Recruit' && hit(RECRUIT_BTN, p);
  backHover = screen === 'section' && hit(BACK, p);
  titleBtnHover = (screen === 'main' || screen === 'section') && hit(TITLE_BTN, p);
  rosterClearHover = screen === 'section' && openSection.name === 'Roster' && hit(ROSTER_CLEAR_BTN, p);
  if (schemeDrag) { schemeDrag.x = p.x; schemeDrag.y = p.y; }
  schemeHover = screen === 'section' && openSection.name === 'Scheme' ? scheme.findIndex((e, i) => e && hit(SCHEME_SLOTS[i], p)) : -1;
  canvas.style.cursor = isClickable(p) ? 'pointer' : 'default';
});
canvas.addEventListener('pointerleave', () => { hover = -1; pressed = -1; plusHover = false; plusPressed = false; moveHover = -1; movePressed = -1; recruitBtnHover = false; recruitBtnPressed = false; rosterClearHover = false; rosterClearPressed = false; backHover = false; backPressed = false; titleBtnHover = false; titleBtnPressed = false; schemeDrag = null; schemeHover = -1; });
canvas.addEventListener('pointerdown', e => {
  const p = toArt(e);
  if (screen === 'intro') return;
  if (screen !== 'title' && hit(TITLE_BTN, p)) { titleBtnPressed = true; return; }
  if (screen === 'title') {
    const b = titleButtons.find(b => hit(b, p));
    if (b) b.onClick();
  } else if (screen === 'main') {
    pressed = hubIndexAt(p);
  } else {
    handleSectionDown(p);
  }
});
canvas.addEventListener('pointerup', e => {
  const p = toArt(e);
  if (titleBtnPressed) {
    titleBtnPressed = false;
    if (hit(TITLE_BTN, p)) { screen = 'title'; return; }
  }
  if (screen === 'main' && pressed !== -1 && hubIndexAt(p) === pressed) {
    openSectionAt(pressed);
  }
  pressed = -1;
  plusPressed = false;
  movePressed = -1;
  recruitBtnPressed = false;
  rosterClearPressed = false;
  backPressed = false;
  if (schemeDrag) {
    // Dropped on an empty slot installs the figure; anywhere else it returns to the top-left list.
    const i = SCHEME_SLOTS.findIndex((s, k) => !scheme[k] && hit(s, p));
    if (i !== -1) scheme[i] = schemeDrag.entry;
    schemeDrag = null;
  }
});

function drawArt(img, w, h) {
  if (img.complete) ctx.drawImage(img, offsetX, offsetY, w * scale, h * scale);
}
function shade(r, color) {
  ctx.fillStyle = color;
  ctx.fillRect(offsetX + r.x * scale, offsetY + r.y * scale, r.w * scale, r.h * scale);
}
function drawLabelBox(r, label) {
  ctx.strokeStyle = '#ddd';
  ctx.lineWidth = 2;
  ctx.strokeRect(offsetX + r.x * scale, offsetY + r.y * scale, r.w * scale, r.h * scale);
  ctx.fillStyle = '#ddd';
  ctx.font = `${r.h * scale * 0.4}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, offsetX + (r.x + r.w / 2) * scale, offsetY + (r.y + r.h / 2) * scale);
}

function draw() {
  layout();
  const now = performance.now();
  if (screen === 'intro' && now - introStart >= INTRO_END_MS) {
    screen = 'main';
    coins = START_COINS;
    fadeOutStart = now;
  }
  ctx.fillStyle = '#0a0a0f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (screen === 'title') {
    drawArt(titleImg, TITLE_W, TITLE_H);
  } else if (screen === 'intro') {
    drawIntro(now - introStart);
  } else {
    ctx.fillStyle = '#213a34';
    ctx.fillRect(0, HUD_H * scale, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(0, HUD_H * scale);
    if (screen === 'main') {
      drawArt(mainImg, MAIN_W, MAIN_H);
      sections.forEach((s, i) => {
        if (i === pressed) shade(s, 'rgba(0,0,0,0.55)');
        else if (i === hover) shade(s, 'rgba(255,255,255,0.2)');
      });
    } else if (openSection.name === 'Recruit') {
      drawRecruit();
    } else if (openSection.name === 'Roster') {
      drawRoster();
    } else if (openSection.name === 'Scheme') {
      drawScheme();
    } else {
      drawPlaceholder();
    }
    ctx.restore();
    drawCoinCounter();
  }
  if (fadeOutStart >= 0) {
    const a = 1 - (now - fadeOutStart) / INTRO_OUT_MS;
    if (a > 0) {
      ctx.fillStyle = `rgba(10,10,15,${a})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }
  requestAnimationFrame(draw);
}
draw();

// Intro: the title fades to black, then coins appear one at a time in the center.
function startIntro() {
  coins = 0;
  roster = [];
  scheme.fill(null);
  introStart = performance.now();
  screen = 'intro';
}

function drawIntro(t) {
  if (titleImg.complete) {
    const s = Math.min(canvas.width / TITLE_W, canvas.height / TITLE_H);
    ctx.drawImage(titleImg, (canvas.width - TITLE_W * s) / 2, (canvas.height - TITLE_H * s) / 2, TITLE_W * s, TITLE_H * s);
  }
  ctx.fillStyle = `rgba(10,10,15,${Math.min(1, t / INTRO_FADE_MS)})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (!MOVE_ON_IMG.complete) return;
  const shown = Math.min(START_COINS, Math.max(0, Math.floor((t - INTRO_FADE_MS) / INTRO_COIN_MS) + 1));
  const gap = 20;
  const x0 = MAIN_W / 2 - (START_COINS * INTRO_ICON.w + (START_COINS - 1) * gap) / 2;
  const y = MAIN_H / 2 - INTRO_ICON.h / 2;
  ctx.save();
  ctx.translate(0, HUD_H * scale);
  for (let i = 0; i < shown; i++) {
    ctx.drawImage(MOVE_ON_IMG, offsetX + (x0 + i * (INTRO_ICON.w + gap)) * scale, offsetY + y * scale, INTRO_ICON.w * scale, INTRO_ICON.h * scale);
  }
  ctx.restore();
}

// Black strip at the top of the screen with the coin art and the coin number to its left.
function drawCoinCounter() {
  const h = HUD_H * scale;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, h);
  const tbX = offsetX + TITLE_BTN.x * scale, tbY = (HUD_H + TITLE_BTN.y) * scale;
  const tbW = TITLE_BTN.w * scale, tbH = TITLE_BTN.h * scale;
  if (MOVE_IMG.complete) ctx.drawImage(MOVE_IMG, tbX, tbY, tbW, tbH);
  if (titleBtnPressed) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(tbX, tbY, tbW, tbH); }
  else if (titleBtnHover) { ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(tbX, tbY, tbW, tbH); }
  ctx.fillStyle = INK;
  ctx.font = `${22 * scale}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('title', tbX + tbW / 2, tbY + tbH / 2);
  const artW = COIN_ART_W * scale * COIN_HUD_SCALE, artH = COIN_ART_H * scale * COIN_HUD_SCALE;
  const artX = canvas.width - 24 * scale - artW;
  const artY = (h - artH) / 2;
  if (COIN_ART.complete) ctx.drawImage(COIN_ART, artX, artY, artW, artH);
  ctx.font = `${36 * scale}px monospace`;
  ctx.fillStyle = '#ddd';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(coins), artX - 16 * scale, h / 2);
}

function artText(str, x, y, size, color, align = 'center') {
  ctx.fillStyle = color;
  ctx.font = `${size * scale}px monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, offsetX + x * scale, offsetY + y * scale);
}

function openSectionAt(i) {
  openSection = sections[i];
  if (openSection.name === 'Recruit') startRecruit();
  screen = 'section';
}

// Bumped on every new recruit visit so deals still running from an earlier visit stop.
let dealRun = 0;
// Number of deals still running; draw is ignored while one is in progress.
let activeDeals = 0;

function drawFromDeck() {
  return recruit.deck.length ? makeCard(recruit.deck.shift()) : null;
}

// Each card gets a fixed random tilt, up to CARD_TILT_DEG either way, when it is created.
function makeCard(name, mult = 1) {
  return { name, mult, matches: 0, angle: (Math.random() * 2 - 1) * CARD_TILT_DEG * Math.PI / 180 };
}

// Shuffles the full deck and clears the hand. The hand starts empty; cards come from the coin cost button or draw.
function startRecruit() {
  dealRun++;
  recruit.deck = shuffle([...CARD_NAMES]);
  recruit.hand = [];
  recruit.coinCostUsed = false;
  recruit.selected.clear();
  recruit.movesLeft = recruit.movesMax;
  recruit.scoreOpen = false;
  recruit.scoreTotals = {};
  recruit.scorePrev = {};
}

// Spends one coin to deal COIN_DEAL cards. The button locks after one use until the next startRecruit().
function useCoinCost() {
  if (recruit.coinCostUsed || coins === 0 || activeDeals > 0) return;
  coins--;
  recruit.coinCostUsed = true;
  fillHand(Math.min(HAND_MAX, recruit.hand.length + COIN_DEAL), DEAL_DELAY_MS, drawFromDeck, dealRun);
}

function shuffle(cards) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

// Adds cards to the hand one at a time until it holds `target` cards or nextCard() returns null.
async function fillHand(target, delayMs, nextCard, run) {
  activeDeals++;
  try {
    while (recruit.hand.length < target) {
      await new Promise(resolve => setTimeout(resolve, delayMs));
      if (run !== dealRun || recruit.hand.length >= target) return;
      const card = nextCard();
      if (!card) return;
      recruit.hand.push(card);
    }
  } finally {
    activeDeals--;
  }
}

// Merges two selected cards of the same kind into one card with their combined multiplier.
// A card that has already been matched MAX_MATCHES times can't be matched again.
function matchSelected() {
  if (recruit.selected.size !== 2) return false;
  const [a, b] = [...recruit.selected].sort((x, y) => x - y);
  const [keep, merge] = [recruit.hand[a], recruit.hand[b]];
  if (keep.name !== merge.name) return false;
  if (keep.matches >= MAX_MATCHES || merge.matches >= MAX_MATCHES) return false;
  keep.mult += merge.mult;
  keep.matches = Math.max(keep.matches, merge.matches) + 1;
  recruit.hand.splice(b, 1);
  recruit.selected.clear();
  return true;
}

// Removes exactly two selected cards from the hand.
function destroySelected() {
  if (recruit.selected.size !== 2) return false;
  recruit.hand = recruit.hand.filter((_, i) => !recruit.selected.has(i));
  recruit.selected.clear();
  return true;
}

function useMove(name) {
  if (recruit.movesLeft === 0) return;
  // Draw does nothing when every hand slot is full, so no move is spent.
  // Score counts the hand in a popup and spends a move each time it is used.
  if (name === 'score') {
    // Each score adds the hand's symbols to the running total; only the new ones are typed out.
    recruit.scorePrev = { ...recruit.scoreTotals };
    countHandSymbols().forEach(r => { recruit.scoreTotals[r.name] = (recruit.scoreTotals[r.name] || 0) + r.count; });
    recruit.scoreOpen = true;
    recruit.scoreStart = performance.now();
    spendMove();
    return;
  }
  if (name === 'draw') {
    if (activeDeals > 0 || recruit.hand.length >= HAND_MAX) return;
    fillHand(recruit.hand.length + 1, DEAL_DELAY_MS, drawFromDeck, dealRun);
  }
  if (name === 'match' && !matchSelected()) return;
  if (name === 'destroy' && !destroySelected()) return;
  spendMove();
  console.log(name);
}

function spendMove() {
  recruit.movesLeft--;
}

function handleSectionDown(p) {
  if (openSection.name === 'Roster' && hit(ROSTER_CLEAR_BTN, p)) { rosterClearPressed = true; roster.length = 0; scheme.fill(null); return; }
  if (openSection.name === 'Scheme') {
    if (hit(BACK, p)) { backPressed = true; screen = 'main'; return; }
    const fig = schemeHits.find(r => hit(r, p));
    if (fig) { schemeDrag = { entry: fig.entry, x: p.x, y: p.y }; return; }
    // Pressing an installed figure lifts it off the map so it can be moved.
    const i = scheme.findIndex((e, k) => e && hit(SCHEME_SLOTS[k], p));
    if (i !== -1) { schemeDrag = { entry: scheme[i], x: p.x, y: p.y }; scheme[i] = null; }
    return;
  }
  if (openSection.name === 'Roster' && !hit(BACK, p)) {
    for (const r of rosterHits) {
      if (!hit(r, p)) continue;
      if (r.lead) {
        const e = roster[r.row];
        e.figure = (e.figure + 1) % CUT_THROAT_IMGS.length;
        e.slots = e.figure + 1;
        for (const j of e.equipped) if (j >= e.slots) e.equipped.delete(j);
        return;
      }
      const eq = roster[r.row].equipped;
      if (eq.has(r.col)) eq.delete(r.col);
      else if (eq.size < roster[r.row].slots) eq.add(r.col);
      return;
    }
  }
  if (openSection.name !== 'Recruit') {
    if (hit(BACK, p)) { backPressed = true; screen = 'main'; }
    return;
  }
  if (recruit.deckOpen) {
    if (hit(DECK_CLOSE, p)) recruit.deckOpen = false;
    return;
  }
  if (recruit.scoreOpen) {
    if (hit(DECK_CLOSE, p)) recruit.scoreOpen = false;
    return;
  }
  if (hit(BACK, p)) { backPressed = true; screen = 'main'; }
  else if (hit(DECK_RECT, p)) recruit.deckOpen = true;
  else if (hit(PLUS_BTN, p)) { plusPressed = true; recruit.movesLeft = recruit.movesMax; recruit.hands++; }
  else if (hit(RECRUIT_BTN, p)) { recruitBtnPressed = true; addToRoster(); }
  else {
    const mi = MOVE_BUTTONS.findIndex(b => hit(b, p));
    if (mi !== -1) {
      movePressed = mi;
      useMove(MOVE_BUTTONS[mi].name); return; }
    if (hit(COIN_COST_BTN, p)) { useCoinCost(); return; }
    const slot = HAND_SLOTS.findIndex((s, i) => i < recruit.hand.length && hit(s, p));
    if (slot !== -1) {
      if (recruit.selected.has(slot)) recruit.selected.delete(slot);
      else recruit.selected.add(slot);
    }
  }
}

// Recruit press: adds a roster row holding a copy of the hand. A full roster ignores the press.
// The figure starts as cut_throat02 (index 1), so the row starts with 2 slots.
function addToRoster() {
  if (roster.length >= ROSTER_SLOT_COUNT) return;
  roster.push({ figure: 1, hand: recruit.hand.map(card => ({ ...card })), slots: 2, equipped: new Set() });
}

function cardImage(card) {
  const stage = card.mult >= 3 ? 3 : card.mult >= 2 ? 2 : 0;
  return stage && MATCHED_IMGS[card.name] ? MATCHED_IMGS[card.name][stage] : CARD_IMGS[card.name];
}

// Draws each roster row and rebuilds rosterHits (art coordinates). Clicking a figure cycles cut_throat01-03 and sets
// its slot count to match; hand cards toggle equipped up to that count.
function drawRoster() {
  drawArt(ROSTER_IMG, MAIN_W, MAIN_H);
  rosterHits = [];
  roster.forEach((e, i) => {
    const lead = { x: ROSTER_BACK.x, y: ROSTER_BACK_Y[i], w: ROSTER_BACK.w, h: ROSTER_BACK.h, row: i, lead: true };
    const figure = CUT_THROAT_IMGS[e.figure];
    if (figure.complete) ctx.drawImage(figure, offsetX + lead.x * scale, offsetY + lead.y * scale, lead.w * scale, lead.h * scale);
    artText(String(e.slots), lead.x + lead.w / 2, lead.y + lead.h - 14, 22, '#ddd');
    rosterHits.push(lead);
    e.hand.forEach((card, j) => {
      const r = { x: ROSTER_BAR.x + 12 + j * (ROSTER_CARD.w + 10), y: ROSTER_BAR_Y[i] + (ROSTER_BAR.h - ROSTER_CARD.h) / 2, w: ROSTER_CARD.w, h: ROSTER_CARD.h, row: i, col: j, lead: false };
      const img = cardImage(card);
      if (img.complete) ctx.drawImage(img, offsetX + r.x * scale, offsetY + r.y * scale, r.w * scale, r.h * scale);
      if (e.equipped.has(j)) {
        ctx.strokeStyle = '#e0c060';
        ctx.lineWidth = 4;
        ctx.strokeRect(offsetX + r.x * scale, offsetY + r.y * scale, r.w * scale, r.h * scale);
      }
      rosterHits.push(r);
    });
  });
  drawBackButton();
  if (MOVE_IMG.complete) ctx.drawImage(MOVE_IMG, offsetX + ROSTER_CLEAR_BTN.x * scale, offsetY + ROSTER_CLEAR_BTN.y * scale, ROSTER_CLEAR_BTN.w * scale, ROSTER_CLEAR_BTN.h * scale);
  if (rosterClearPressed) shade(ROSTER_CLEAR_BTN, 'rgba(0,0,0,0.55)');
  else if (rosterClearHover) shade(ROSTER_CLEAR_BTN, 'rgba(255,255,255,0.2)');
  artText('clear', ROSTER_CLEAR_BTN.x + ROSTER_CLEAR_BTN.w / 2, ROSTER_CLEAR_BTN.y + ROSTER_CLEAR_BTN.h / 2, 22, INK);
}

function drawSchemeFigure(e, r) {
  const img = CUT_THROAT_IMGS[e.figure];
  if (img.complete) ctx.drawImage(img, offsetX + r.x * scale, offsetY + r.y * scale, r.w * scale, r.h * scale);
}

// Hovering an installed figure shows the cards it has equipped in a panel above (or below) its slot.
function drawSchemePopup(i) {
  const e = scheme[i], s = SCHEME_SLOTS[i];
  const cards = [...e.equipped].sort((a, b) => a - b);
  const pad = 8, { pitch, w: cw, h: ch } = SCHEME_CARD;
  const w = cards.length ? cards.length * pitch - (pitch - cw) + pad * 2 : 130;
  const h = cards.length ? ch + pad * 2 : 40;
  const x = Math.min(Math.max(s.x + s.w / 2 - w / 2, 4), MAIN_W - w - 4);
  let y = s.y - h - 6;
  if (y < 4) y = s.y + s.h + 6;
  shade({ x, y, w, h }, '#1b2b28');
  if (!cards.length) { artText('no cards', x + w / 2, y + h / 2, 16, '#ddd'); return; }
  cards.forEach((j, n) => {
    const img = cardImage(e.hand[j]);
    if (img.complete) ctx.drawImage(img, offsetX + (x + pad + n * pitch) * scale, offsetY + (y + pad) * scale, cw * scale, ch * scale);
  });
}

// Top-left shows rostered cut throats that are not installed yet, with their equipped cards to the right.
// Installed figures are drawn in their slots; the dragged figure follows the pointer.
function drawScheme() {
  drawArt(SCHEME_IMG, MAIN_W, MAIN_H);
  const dragging = schemeDrag ? schemeDrag.entry : null;
  schemeHits = [];
  roster.filter(e => e !== dragging && !scheme.includes(e)).slice(0, SCHEME_FIG_Y.length).forEach((e, k) => {
    const r = { x: SCHEME_FIG.x, y: SCHEME_FIG_Y[k], w: SCHEME_FIG.w, h: SCHEME_FIG.h, entry: e };
    drawSchemeFigure(e, r);
    schemeHits.push(r);
    [...e.equipped].sort((a, b) => a - b).forEach((j, n) => {
      const img = cardImage(e.hand[j]);
      const x = SCHEME_CARD.x + n * SCHEME_CARD.pitch, y = r.y + 2;
      if (img.complete) ctx.drawImage(img, offsetX + x * scale, offsetY + y * scale, SCHEME_CARD.w * scale, SCHEME_CARD.h * scale);
    });
  });
  scheme.forEach((e, i) => { if (e) drawSchemeFigure(e, SCHEME_SLOTS[i]); });
  if (schemeDrag) {
    const target = SCHEME_SLOTS.findIndex((s, k) => !scheme[k] && hit(s, schemeDrag));
    if (target !== -1) shade(SCHEME_SLOTS[target], 'rgba(224,192,96,0.35)');
    drawSchemeFigure(schemeDrag.entry, { x: schemeDrag.x - SCHEME_FIG.w / 2, y: schemeDrag.y - SCHEME_FIG.h / 2, w: SCHEME_FIG.w, h: SCHEME_FIG.h });
  } else if (schemeHover !== -1 && scheme[schemeHover]) {
    drawSchemePopup(schemeHover);
  }
  drawBackButton();
}

function drawPlaceholder() {
  ctx.fillStyle = '#1b2b28';
  ctx.fillRect(offsetX, offsetY, MAIN_W * scale, MAIN_H * scale);
  artText(openSection.name, MAIN_W / 2, MAIN_H / 2, 85, '#ddd');
  drawBackButton();
}

function drawRecruit() {
  drawArt(recruitImg, MAIN_W, MAIN_H);
  // Cover the baked-in HAND label and its panel edge, then redraw the label further right.
  shade({ x: 30, y: 380, w: 116, h: 25 }, '#213a34');
  shade({ x: 30, y: 405, w: 116, h: 15 }, PANEL);
  artText('HAND', HAND_LABEL.x, HAND_LABEL.y, 26, '#6f8f86', 'left');

  const coinImg = recruit.coinCostUsed ? COIN_COST_STOP_IMG : COIN_COST_IMG;
  if (coinImg.complete) ctx.drawImage(coinImg, offsetX + COIN_COST_BTN.x * scale, offsetY + COIN_COST_BTN.y * scale, COIN_COST_BTN.w * scale, COIN_COST_BTN.h * scale);

  shade({ x: NAME_BOX.x + 4, y: NAME_BOX.y + 4, w: NAME_BOX.w - 8, h: NAME_BOX.h - 8 }, CARD);
  artText(recruit.name, NAME_BOX.x + NAME_BOX.w / 2, NAME_BOX.y + NAME_BOX.h / 2, 32, INK);

  shade({ x: HANDS_BOX.x + 4, y: HANDS_BOX.y + 4, w: HANDS_BOX.w - 8, h: HANDS_BOX.h - 8 }, CARD);
  artText('hands:', HANDS_BOX.x + HANDS_BOX.w / 2, HANDS_BOX.y + 26, 20, INK);
  artText(String(recruit.hands), HANDS_BOX.x + HANDS_BOX.w / 2, HANDS_BOX.y + 62, 44, INK);

  shade(MOVES_AREA, PANEL);
  if (PLUS_IMG.complete) ctx.drawImage(PLUS_IMG, offsetX + PLUS_BTN.x * scale, offsetY + PLUS_BTN.y * scale, PLUS_BTN.w * scale, PLUS_BTN.h * scale);
  if (plusPressed) shade(PLUS_BTN, 'rgba(0,0,0,0.55)');
  else if (plusHover) shade(PLUS_BTN, 'rgba(255,255,255,0.2)');
  MOVE_BUTTONS.forEach((b, i) => {
    if (MOVE_IMG.complete) ctx.drawImage(MOVE_IMG, offsetX + b.x * scale, offsetY + b.y * scale, b.w * scale, b.h * scale);
    if (i === movePressed) shade(b, 'rgba(0,0,0,0.55)');
    else if (i === moveHover) shade(b, 'rgba(255,255,255,0.2)');
    artText(b.name, b.x + b.w / 2, b.y + b.h / 2, 30, INK); // temporary label
  });
  if (MOVE_IMG.complete) ctx.drawImage(MOVE_IMG, offsetX + RECRUIT_BTN.x * scale, offsetY + RECRUIT_BTN.y * scale, RECRUIT_BTN.w * scale, RECRUIT_BTN.h * scale);
  if (recruitBtnPressed) shade(RECRUIT_BTN, 'rgba(0,0,0,0.55)');
  else if (recruitBtnHover) shade(RECRUIT_BTN, 'rgba(255,255,255,0.2)');
  artText('recruit', RECRUIT_BTN.x + RECRUIT_BTN.w / 2, RECRUIT_BTN.y + RECRUIT_BTN.h / 2, 22, INK); // temporary label
  for (let i = 0; i < recruit.movesMax; i++) {
    const img = i < recruit.movesLeft ? MOVE_ON_IMG : MOVE_OFF_IMG;
    if (img.complete) ctx.drawImage(img, offsetX + (812 + i * 67 - 32.5) * scale, offsetY + (70 - 33.5) * scale, 65 * scale, 67 * scale);
  }

  shade(HAND_AREA, PANEL);
  HAND_SLOTS.forEach((s, i) => {
    const card = recruit.hand[i];
    const inset = 0.1;
    ctx.drawImage(SLOT_IMG, offsetX + (s.x + s.w * inset) * scale, offsetY + (s.y + s.h * inset) * scale, s.w * 0.8 * scale, s.h * 0.8 * scale);
    if (card && CARD_IMGS[card.name].complete) {
        const w = s.w * scale, h = s.h * scale;
        const img = cardImage(card);
        ctx.save();
        ctx.translate(offsetX + (s.x + s.w / 2) * scale, offsetY + (s.y + s.h / 2) * scale);
        ctx.rotate(card.angle);
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
        if (recruit.selected.has(i)) {
          ctx.fillStyle = 'rgba(255,255,255,0.3)';
          ctx.fillRect(-w / 2, -h / 2, w, h);
        }
        ctx.restore();
    }
  });

  drawBackButton();
  if (recruit.deckOpen) drawDeckOverlay();
  if (recruit.scoreOpen) drawScoreOverlay();
}

// Back button art with the same hover and press shading as the other buttons.
function drawBackButton() {
  if (BACK_IMG.complete) ctx.drawImage(BACK_IMG, offsetX + BACK.x * scale, offsetY + BACK.y * scale, BACK.w * scale, BACK.h * scale);
  if (backPressed) shade(BACK, 'rgba(0,0,0,0.55)');
  else if (backHover) shade(BACK, 'rgba(255,255,255,0.2)');
}

// Number of symbols on a card: matched cards show 2 or 3, everything else shows 1.
function cardSymbols(card) {
  return MATCHED_IMGS[card.name] ? Math.min(card.mult, 3) : 1;
}

// Totals the symbols in the hand per card kind, in deck order.
function countHandSymbols() {
  const totals = {};
  recruit.hand.forEach(c => { totals[c.name] = (totals[c.name] || 0) + cardSymbols(c); });
  return Object.keys(DECK_COUNTS).filter(k => totals[k]).map(k => ({ name: k, count: totals[k] }));
}

// Icon crop from the base card art: the symbol panel, or the whole card for the envelope.
function drawSymbolIcon(name, x, y, w, h) {
  const img = CARD_IMGS[name];
  if (!img.complete) return;
  const src = name === 'envelope' ? { x: 0, y: 0, w: 164, h: 230 } : { x: 36, y: 44, w: 92, h: 108 };
  ctx.drawImage(img, src.x, src.y, src.w, src.h, offsetX + x * scale, offsetY + y * scale, w * scale, h * scale);
}

// Score window: one row per symbol kind from the running total. Symbols from earlier scores are
// already shown; the new ones are typed out one item at a time (the count for a new row, then each icon).
function drawScoreOverlay() {
  const SCORE_TYPE_MS = 120;
  shade({ x: 0, y: 0, w: MAIN_W, h: MAIN_H }, 'rgba(0,0,0,0.7)');
  shade(DECK_PANEL, '#1b2b28');
  artText('symbols scored', DECK_PANEL.x + DECK_PANEL.w / 2, DECK_PANEL.y + 40, 30, '#ddd');
  const rows = Object.keys(DECK_COUNTS).filter(k => recruit.scoreTotals[k]).map(k => ({ name: k, count: recruit.scoreTotals[k], prev: recruit.scorePrev[k] || 0 }));
  if (rows.length === 0) artText('no cards in hand', DECK_PANEL.x + DECK_PANEL.w / 2, DECK_PANEL.y + 150, 26, '#ddd');
  const rowStep = Math.min(58, 330 / rows.length), iconH = Math.min(42, rowStep - 6), iconW = iconH * 36 / 42;
  let revealed = Math.floor((performance.now() - recruit.scoreStart) / SCORE_TYPE_MS);
  rows.forEach((r, i) => {
    const y = DECK_PANEL.y + 80 + i * rowStep;
    const step = Math.min(iconW + 4, 700 / r.count);
    if (r.prev || revealed-- > 0) artText(`x${r.count}`, DECK_PANEL.x + 30, y + iconH / 2, 32, '#ddd', 'left');
    for (let n = 0; n < r.count; n++) {
      if (n < r.prev || revealed-- > 0) drawSymbolIcon(r.name, DECK_PANEL.x + 120 + n * step, y, iconW, iconH);
    }
  });
  drawLabelBox(DECK_CLOSE, 'close');
}

function drawDeckOverlay() {
  shade({ x: 0, y: 0, w: MAIN_W, h: MAIN_H }, 'rgba(0,0,0,0.7)');
  shade(DECK_PANEL, '#1b2b28');
  artText(`remaining cards: ${recruit.deck.length}`, DECK_PANEL.x + DECK_PANEL.w / 2, DECK_PANEL.y + 40, 30, '#ddd');
  if (recruit.deck.length === 0) {
    artText('deck is empty', DECK_PANEL.x + DECK_PANEL.w / 2, DECK_PANEL.y + 150, 26, '#ddd');
  }
  const cw = 105, ch = 147, gap = 10, perRow = 7;
  const startX = DECK_PANEL.x + (DECK_PANEL.w - (perRow * cw + (perRow - 1) * gap)) / 2;
  recruit.deck.forEach((name, i) => {
    const img = CARD_IMGS[name];
    if (!img.complete) return;
    const col = i % perRow, row = Math.floor(i / perRow);
    ctx.drawImage(img,
      offsetX + (startX + col * (cw + gap)) * scale,
      offsetY + (DECK_PANEL.y + 70 + row * (ch + gap)) * scale,
      cw * scale, ch * scale);
  });
  drawLabelBox(DECK_CLOSE, 'close');
}
