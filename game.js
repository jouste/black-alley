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

let scale = 1, offsetX = 0, offsetY = 0;
let screen = 'title'; // 'title' | 'main' | 'section'
let openSection = null;
let hover = -1, pressed = -1;

const titleButtons = [
  { x: 693, y: 350, w: 242, h: 102, onClick: () => { screen = 'main'; } },
  { x: 693, y: 474, w: 242, h: 108, onClick: () => console.log('continue') },
];
const sections = [
  { name: 'Recruit', x: 10, y: 8, w: 345, h: 540 },
  { name: 'Roster', x: 10, y: 556, w: 345, h: 138 },
  { name: 'Scheme', x: 362, y: 8, w: 371, h: 687 },
  { name: 'Stalk', x: 740, y: 8, w: 345, h: 687 },
];
const BACK = { x: 30, y: 30, w: 140, h: 56 };

// Recruit screen layout, in art pixels.
const RECRUIT_BACK = { x: 900, y: 330, w: 140, h: 56 };
const DECK_RECT = { x: 22, y: 110, w: 150, h: 215 };
const DECK_PANEL = { x: 120, y: 80, w: 850, h: 500 };
const DECK_CLOSE = { x: 405, y: 500, w: 140, h: 44 };
const NAME_BOX = { x: 256, y: 39, w: 212, h: 62 };
const HANDS_BOX = { x: 440, y: 240, w: 108, h: 94 };
const MOVES_AREA = { x: 780, y: 40, w: 270, h: 64 };
const PLUS_BTN = { x: 544, y: 44, w: 52, h: 52 };
const PLUS_IMG = loadImage('screens/button-plus.png');
const MOVE_IMG = loadImage('screens/button_recruit-move.png');
// Hover and press state for the plus button, which refills moves.
let plusHover = false, plusPressed = false;
let moveHover = -1, movePressed = -1;
const MOVE_BUTTONS = [
  { name: 'draw', x: 652, y: 122, w: 148, h: 62 },
  { name: 'destroy', x: 822, y: 122, w: 146, h: 62 },
  { name: 'match', x: 652, y: 195, w: 148, h: 62 },
  { name: 'score', x: 822, y: 195, w: 146, h: 62 },
];
const CONFIRM_BTN = { x: 822, y: 362, w: 146, h: 50 };
const CANCEL_BTN = { x: 652, y: 362, w: 148, h: 50 };
const HAND_AREA = { x: 184, y: 424, w: 668, h: 232 };
const HAND_MAX = 6, INITIAL_DEAL = 4;
const DEAL_DELAY_MS = 350;
const CARD_TILT_DEG = 3;
const HAND_SLOTS = Array.from({ length: HAND_MAX }, (_, i) => ({ x: 28 + i * 174, y: 425, w: 164, h: 230 }));
const PANEL = '#3f5b54', CARD = '#51756c', INK = '#0a0a0f';
const DECK_COUNTS = { dagger: 3, guard: 2, candle: 2, coin: 3, omen: 2, death: 1, envelope: 1, sneak: 3 };
const CARD_NAMES = Object.entries(DECK_COUNTS).flatMap(([name, n]) => Array(n).fill(name));
const CARD_IMGS = Object.fromEntries(Object.keys(DECK_COUNTS).map(k => [k, loadImage(`cards/ba_card_${k}.png`)]));
// Matched-card art by match stage: 2 = matched once or twice, 3 = matched the third time.
// Death and envelope have no matched version.
const MAX_MATCHES = 3;
const MATCHED_IMGS = Object.fromEntries(['candle', 'coin', 'dagger', 'guard', 'omen', 'sneak'].map(k => [k, {
  2: loadImage(`cards/ba_card_${k}2.png`),
  3: loadImage(`cards/ba_card_${k}3.png`),
}]));
const SLOT_IMG = loadImage('cards/ba_card_slot.png');

// Placeholder recruit state. Rules for moves and dealing are not defined yet.
const recruit = {
  name: 'NAME.',
  hands: 1,
  movesMax: 4,
  movesLeft: 4,
  deck: [...CARD_NAMES],
  hand: [],
  selected: new Set(),
  pending: null,
  deckOpen: false,
};

function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener('resize', resize); resize();

function layout() {
  const f = screen === 'title' ? { w: TITLE_W, h: TITLE_H } : { w: MAIN_W, h: MAIN_H };
  scale = Math.min(canvas.width / f.w, canvas.height / f.h);
  offsetX = (canvas.width - f.w * scale) / 2;
  offsetY = (canvas.height - f.h * scale) / 2;
}

function toArt(e) {
  layout();
  return { x: (e.clientX - offsetX) / scale, y: (e.clientY - offsetY) / scale };
}
function hit(r, p) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
function hubIndexAt(p) { return sections.findIndex(s => hit(s, p)); }
function sectionTargets() {
  if (openSection.name !== 'Recruit') return [BACK];
  if (recruit.deckOpen) return [DECK_CLOSE];
  return [RECRUIT_BACK, DECK_RECT, PLUS_BTN, ...MOVE_BUTTONS, ...(recruit.pending ? [CONFIRM_BTN, CANCEL_BTN] : []), ...recruit.hand.map((_, i) => HAND_SLOTS[i])];
}
function isClickable(p) {
  if (screen === 'title') return titleButtons.some(b => hit(b, p));
  if (screen === 'main') return hubIndexAt(p) !== -1;
  return sectionTargets().some(r => hit(r, p));
}

canvas.addEventListener('pointermove', e => {
  const p = toArt(e);
  hover = screen === 'main' ? hubIndexAt(p) : -1;
  plusHover = screen === 'section' && openSection.name === 'Recruit' && hit(PLUS_BTN, p);
  moveHover = screen === 'section' && openSection.name === 'Recruit' ? MOVE_BUTTONS.findIndex(b => hit(b, p)) : -1;
  canvas.style.cursor = isClickable(p) ? 'pointer' : 'default';
});
canvas.addEventListener('pointerleave', () => { hover = -1; pressed = -1; plusHover = false; plusPressed = false; moveHover = -1; movePressed = -1; });
canvas.addEventListener('pointerdown', e => {
  const p = toArt(e);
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
  if (screen === 'main' && pressed !== -1 && hubIndexAt(p) === pressed) {
    openSectionAt(pressed);
  }
  pressed = -1;
  plusPressed = false;
  movePressed = -1;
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
  ctx.fillStyle = '#0a0a0f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (screen === 'title') {
    drawArt(titleImg, TITLE_W, TITLE_H);
  } else if (screen === 'main') {
    drawArt(mainImg, MAIN_W, MAIN_H);
    sections.forEach((s, i) => {
      if (i === pressed) shade(s, 'rgba(0,0,0,0.55)');
      else if (i === hover) shade(s, 'rgba(255,255,255,0.2)');
    });
  } else if (openSection.name === 'Recruit') {
    drawRecruit();
  } else {
    drawPlaceholder();
  }
  requestAnimationFrame(draw);
}
draw();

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

// Shuffles the full deck, clears the hand, and deals the opening hand one card at a time.
function startRecruit() {
  dealRun++;
  recruit.deck = shuffle([...CARD_NAMES]);
  recruit.hand = [];
  recruit.selected.clear();
  cancelPending();
  fillHand(INITIAL_DEAL, DEAL_DELAY_MS, drawFromDeck, dealRun);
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
  if (name === 'draw') {
    if (activeDeals > 0 || recruit.hand.length >= HAND_MAX) return;
    fillHand(recruit.hand.length + 1, DEAL_DELAY_MS, drawFromDeck, dealRun);
  }
  if (name === 'match' && !matchSelected()) return;
  if (name === 'destroy') {
    // Destroy is chosen first, then cards are picked and confirmed; the move is spent on confirm.
    recruit.pending = 'destroy';
    recruit.selected.clear();
    return;
  }
  spendMove();
  console.log(name);
}

// Spends one move. When the last move is used, the empty hand slots are refilled with coins.
function spendMove() {
  recruit.movesLeft--;
  if (recruit.movesLeft === 0) dealCoinsToEmptySlots();
}

// Deals new coin cards one at a time into empty hand slots, waiting DEAL_DELAY_MS before each.
function dealCoinsToEmptySlots() {
  fillHand(HAND_MAX, DEAL_DELAY_MS, () => makeCard('coin'), dealRun);
}

function cancelPending() {
  recruit.pending = null;
  recruit.selected.clear();
}

function confirmPending() {
  if (recruit.pending === 'destroy' && destroySelected()) {
    spendMove();
    recruit.pending = null;
  }
}

function handleSectionDown(p) {
  if (openSection.name !== 'Recruit') {
    if (hit(BACK, p)) screen = 'main';
    return;
  }
  if (recruit.deckOpen) {
    if (hit(DECK_CLOSE, p)) recruit.deckOpen = false;
    return;
  }
  if (hit(RECRUIT_BACK, p)) { cancelPending(); screen = 'main'; }
  else if (hit(DECK_RECT, p)) recruit.deckOpen = true;
  else if (hit(PLUS_BTN, p)) { plusPressed = true; recruit.movesLeft = recruit.movesMax; recruit.hands++; }
  else {
    if (recruit.pending && hit(CONFIRM_BTN, p)) { confirmPending(); return; }
    if (recruit.pending && hit(CANCEL_BTN, p)) { cancelPending(); return; }
    const mi = MOVE_BUTTONS.findIndex(b => hit(b, p));
    if (mi !== -1) {
      movePressed = mi;
      if (recruit.pending) cancelPending(); useMove(MOVE_BUTTONS[mi].name); return; }
    const slot = HAND_SLOTS.findIndex((s, i) => i < recruit.hand.length && hit(s, p));
    if (slot !== -1) {
      if (recruit.selected.has(slot)) recruit.selected.delete(slot);
      else recruit.selected.add(slot);
    }
  }
}

function drawPlaceholder() {
  ctx.fillStyle = '#1b2b28';
  ctx.fillRect(offsetX, offsetY, MAIN_W * scale, MAIN_H * scale);
  artText(openSection.name, MAIN_W / 2, MAIN_H / 2, 85, '#ddd');
  drawLabelBox(BACK, 'back');
}

function drawRecruit() {
  drawArt(recruitImg, MAIN_W, MAIN_H);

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
  for (let i = 0; i < recruit.movesMax; i++) {
    ctx.beginPath();
    ctx.arc(offsetX + (812 + i * 67) * scale, offsetY + 70 * scale, 28 * scale, 0, Math.PI * 2);
    ctx.fillStyle = i < recruit.movesLeft ? '#7fa097' : '#213a34';
    ctx.fill();
    ctx.lineWidth = 3 * scale;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  shade(HAND_AREA, PANEL);
  HAND_SLOTS.forEach((s, i) => {
    const card = recruit.hand[i];
    const inset = 0.1;
    ctx.drawImage(SLOT_IMG, offsetX + (s.x + s.w * inset) * scale, offsetY + (s.y + s.h * inset) * scale, s.w * 0.8 * scale, s.h * 0.8 * scale);
    if (card && CARD_IMGS[card.name].complete) {
        const w = s.w * scale, h = s.h * scale;
        const stage = card.mult >= 3 ? 3 : card.mult >= 2 ? 2 : 0;
        const img = stage && MATCHED_IMGS[card.name] ? MATCHED_IMGS[card.name][stage] : CARD_IMGS[card.name];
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

  if (recruit.pending) {
    shade({ x: CANCEL_BTN.x - 4, y: CANCEL_BTN.y - 4, w: CONFIRM_BTN.x + CONFIRM_BTN.w - CANCEL_BTN.x + 8, h: CANCEL_BTN.h + 8 }, PANEL);
    drawLabelBox(CANCEL_BTN, 'cancel');
    drawLabelBox(CONFIRM_BTN, recruit.selected.size === 2 ? 'confirm' : 'pick 2');
  }
  drawLabelBox(RECRUIT_BACK, 'back');
  if (recruit.deckOpen) drawDeckOverlay();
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
