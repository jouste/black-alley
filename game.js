const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function loadImage(src) {
  const img = new Image();
  img.src = src;
  return img;
}
const titleImg = loadImage('screens/title-screen.png');
const mainImg = loadImage('screens/main-screen.png');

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
  { name: 'Recruit', x: 10, y: 8, w: 345, h: 687 },
  { name: 'Scheme', x: 362, y: 8, w: 371, h: 687 },
  { name: 'Stalk', x: 740, y: 8, w: 345, h: 687 },
];
const BACK = { x: 30, y: 30, w: 140, h: 56 };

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
function isClickable(p) {
  if (screen === 'title') return titleButtons.some(b => hit(b, p));
  if (screen === 'main') return hubIndexAt(p) !== -1;
  return hit(BACK, p);
}

canvas.addEventListener('pointermove', e => {
  const p = toArt(e);
  hover = screen === 'main' ? hubIndexAt(p) : -1;
  canvas.style.cursor = isClickable(p) ? 'pointer' : 'default';
});
canvas.addEventListener('pointerleave', () => { hover = -1; pressed = -1; });
canvas.addEventListener('pointerdown', e => {
  const p = toArt(e);
  if (screen === 'title') {
    const b = titleButtons.find(b => hit(b, p));
    if (b) b.onClick();
  } else if (screen === 'main') {
    pressed = hubIndexAt(p);
  } else if (hit(BACK, p)) {
    screen = 'main';
  }
});
canvas.addEventListener('pointerup', e => {
  const p = toArt(e);
  if (screen === 'main' && pressed !== -1 && hubIndexAt(p) === pressed) {
    openSection = sections[pressed];
    screen = 'section';
  }
  pressed = -1;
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
  } else {
    ctx.fillStyle = '#1b2b28';
    ctx.fillRect(offsetX, offsetY, MAIN_W * scale, MAIN_H * scale);
    ctx.fillStyle = '#ddd';
    ctx.font = `${MAIN_H * scale * 0.12}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(openSection.name, offsetX + (MAIN_W / 2) * scale, offsetY + (MAIN_H / 2) * scale);
    drawLabelBox(BACK, 'back');
  }
  requestAnimationFrame(draw);
}
draw();
