const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener('resize', resize); resize();

function draw() {
  ctx.fillStyle = '#0a0a0f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ddd';
  ctx.font = `${Math.min(canvas.width / 10, 64)}px monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('BLACK ALLEY', canvas.width / 2, canvas.height / 2);
  requestAnimationFrame(draw);
}
draw();
