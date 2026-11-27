// ════════════════════════════════════════════════
//  Star Catcher — Game Logic
// ════════════════════════════════════════════════

// ── Canvas Setup ─────────────────────────────
const cv  = document.getElementById('cv');
const ctx = cv.getContext('2d');
const W   = cv.width;
const H   = cv.height;

// ── DOM References ────────────────────────────
const ov = document.getElementById('ov');
const lf = document.getElementById('lf');

// ── Input State ───────────────────────────────
const keys = {};

// ── Game State ────────────────────────────────
let basket, items, parts, floats, bgStars;
let score, lives, level, spd, fc;
let running = false;
let animId  = null;
let lx      = null;   // last touch X

// ════════════════════════════════════════════════
//  INITIALISE
// ════════════════════════════════════════════════
function init() {
  basket = { x: W / 2 - 44, y: H - 56, w: 88, h: 24 };
  items  = [];
  parts  = [];
  floats = [];

  score = 0;
  lives = 3;
  level = 1;
  spd   = 2.5;
  fc    = 0;

  // Twinkling background stars
  bgStars = Array.from({ length: 55 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: Math.random() * 1.8 + 0.4,
    t: Math.random() * Math.PI * 2   // phase offset for twinkle
  }));

  updateHUD();
}

// ── Update HUD ────────────────────────────────
function updateHUD() {
  document.getElementById('sc').textContent = score;
  document.getElementById('lv').textContent = level;
  document.getElementById('li').textContent =
    '❤️'.repeat(Math.max(0, lives)) +
    '🖤'.repeat(Math.max(0, 3 - lives));
}

// ════════════════════════════════════════════════
//  SPAWNING
// ════════════════════════════════════════════════
function spawnItem() {
  const isBomb = Math.random() < 0.26 + level * 0.025;
  const r      = isBomb ? 22 : 18;

  items.push({
    x:     Math.random() * (W - r * 2) + r,
    y:     -r - 4,
    r,
    bomb:  isBomb,
    vy:    spd + Math.random() * 1.8,
    angle: 0,
    spin:  (Math.random() - 0.5) * 0.07
  });
}

// ════════════════════════════════════════════════
//  DRAWING — BACKGROUND
// ════════════════════════════════════════════════
function drawBackground() {
  // Sky gradient
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0,   '#EAF6FF');
  g.addColorStop(0.5, '#F5FBFF');
  g.addColorStop(1,   '#FFFBF0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Twinkling stars
  bgStars.forEach(s => {
    s.t += 0.04;
    const alpha = 0.18 + 0.32 * Math.abs(Math.sin(s.t));
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(243,166,0,${alpha})`;
    ctx.fill();
  });
}

// ════════════════════════════════════════════════
//  DRAWING — BASKET
// ════════════════════════════════════════════════
function drawBasket() {
  const { x, y, w, h } = basket;
  ctx.save();

  // Drop shadow
  ctx.shadowBlur    = 14;
  ctx.shadowColor   = 'rgba(74,173,232,0.28)';
  ctx.shadowOffsetY = 4;

  // Gradient body (trapezoid shape)
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0,   '#5BC8F5');
  g.addColorStop(0.5, '#4AADE8');
  g.addColorStop(1,   '#2980B9');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x + 10, y);
  ctx.lineTo(x + w - 10, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();

  // Reset shadow
  ctx.shadowBlur    = 0;
  ctx.shadowOffsetY = 0;

  // Gold rim
  ctx.strokeStyle = '#F9C74F';
  ctx.lineWidth   = 3.5;
  ctx.lineCap     = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();

  // White grid lines inside basket
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth   = 1.2;
  for (let i = 1; i < 4; i++) {
    const bx = x + (w / 4) * i;
    ctx.beginPath();
    ctx.moveTo(bx, y + 2);
    ctx.lineTo(bx + (w / 4) * 0.15, y + h);
    ctx.stroke();
  }

  ctx.restore();
}

// ════════════════════════════════════════════════
//  DRAWING — STAR
// ════════════════════════════════════════════════
function drawStar(x, y, r, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Glow
  ctx.shadowBlur  = 18;
  ctx.shadowColor = '#F9C74F';

  // Radial gradient fill
  const g = ctx.createRadialGradient(0, -r * 0.2, 0, 0, 0, r);
  g.addColorStop(0,   '#FFFDE7');
  g.addColorStop(0.4, '#FFD700');
  g.addColorStop(1,   '#F3A600');
  ctx.fillStyle = g;

  // 5-point star path
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = (i % 2 === 0) ? r : r * 0.42;
    const ang = (Math.PI / 5) * i - Math.PI / 2;
    i === 0
      ? ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad)
      : ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  ctx.closePath();
  ctx.fill();

  // Shine highlight
  ctx.shadowBlur  = 0;
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.arc(-r * 0.2, -r * 0.25, r * 0.17, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ════════════════════════════════════════════════
//  DRAWING — BOMB
// ════════════════════════════════════════════════
function drawBomb(x, y, r, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Glow
  ctx.shadowBlur  = 14;
  ctx.shadowColor = 'rgba(255,107,107,0.5)';

  // Bomb body
  const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 0, 0, 0, r);
  g.addColorStop(0,   '#666');
  g.addColorStop(0.6, '#333');
  g.addColorStop(1,   '#111');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Red ring
  ctx.strokeStyle = '#FF6B6B';
  ctx.lineWidth   = 2;
  ctx.stroke();

  ctx.shadowBlur = 0;

  // Fuse rope
  ctx.strokeStyle = '#8B4513';
  ctx.lineWidth   = 2.5;
  ctx.lineCap     = 'round';
  ctx.beginPath();
  ctx.moveTo(r * 0.6, -r * 0.6);
  ctx.bezierCurveTo(r * 1.1, -r * 1.2, r * 0.5, -r * 1.6, r * 0.8, -r * 1.9);
  ctx.stroke();

  // Fuse spark
  ctx.fillStyle   = '#FFD700';
  ctx.shadowBlur  = 8;
  ctx.shadowColor = '#FFD700';
  ctx.beginPath();
  ctx.arc(r * 0.8, -r * 1.9, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Body shine
  ctx.shadowBlur  = 0;
  ctx.fillStyle   = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.3, r * 0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ════════════════════════════════════════════════
//  PARTICLES
// ════════════════════════════════════════════════
function spawnParticles(x, y, isBomb) {
  const count = isBomb ? 14 : 10;
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 / count) * i + Math.random() * 0.5;
    const s   = 2 + Math.random() * 4;
    parts.push({
      x, y,
      vx:    Math.cos(ang) * s,
      vy:    Math.sin(ang) * s - 1,
      r:     isBomb ? Math.random() * 5 + 2 : Math.random() * 4 + 2,
      life:  1,
      decay: 0.04 + Math.random() * 0.03,
      color: isBomb
        ? `hsl(${Math.random() < 0.5 ? 0 : 30}, 90%, 60%)`
        : `hsl(${42 + Math.random() * 20}, 95%, ${55 + Math.random() * 20}%)`
    });
  }
}

// Floating score/damage text
function spawnFloat(x, y, pts) {
  floats.push({ x, y: y - 10, pts, life: 1, vy: -1.4 });
}

// ════════════════════════════════════════════════
//  COLLISION DETECTION
// ════════════════════════════════════════════════
function checkHit(item) {
  const { x, y, r }             = item;
  const { x: bx, y: by, w: bw, h: bh } = basket;
  return (
    y + r > by - 4 &&
    y - r < by + bh + 4 &&
    x + r > bx &&
    x - r < bx + bw
  );
}

// ════════════════════════════════════════════════
//  LEVEL UP FLASH
// ════════════════════════════════════════════════
function flashLevel(lv) {
  lf.textContent  = `🚀 Level ${lv}!`;
  lf.style.opacity = '1';
  setTimeout(() => { lf.style.opacity = '0'; }, 1400);
}

// ════════════════════════════════════════════════
//  MAIN GAME LOOP
// ════════════════════════════════════════════════
function loop() {
  if (!running) return;

  ctx.clearRect(0, 0, W, H);
  drawBackground();
  fc++;

  // --- Spawn items ---
  const spawnRate = Math.max(30 - level * 2, 12);
  if (fc % spawnRate === 0) spawnItem();

  // --- Level up check ---
  const newLevel = Math.floor(score / 60) + 1;
  if (newLevel > level) {
    level = newLevel;
    spd   = 2.5 + level * 0.55;
    flashLevel(level);
    updateHUD();
  }

  // --- Basket movement (keyboard) ---
  if (keys.ArrowLeft  || keys.a) basket.x = Math.max(0, basket.x - 7);
  if (keys.ArrowRight || keys.d) basket.x = Math.min(W - basket.w, basket.x + 7);

  // --- Update & draw items ---
  items = items.filter(item => {
    item.y     += item.vy;
    item.angle += item.spin;

    if (checkHit(item)) {
      spawnParticles(item.x, item.y, item.bomb);

      if (item.bomb) {
        lives--;
        spawnFloat(item.x, item.y, -1);
        updateHUD();
        if (lives <= 0) { endGame(); return false; }
      } else {
        const pts = level;
        score    += pts;
        spawnFloat(item.x, item.y, pts);
        updateHUD();
      }
      return false;
    }

    // Remove if off screen
    if (item.y - item.r > H) return false;

    // Draw
    item.bomb
      ? drawBomb(item.x, item.y, item.r, item.angle)
      : drawStar(item.x, item.y, item.r, item.angle);

    return true;
  });

  // --- Update & draw particles ---
  parts = parts.filter(p => {
    p.x   += p.vx;
    p.y   += p.vy;
    p.vy  += 0.18;        // gravity
    p.life -= p.decay;
    if (p.life <= 0) return false;

    ctx.globalAlpha = p.life;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.globalAlpha = 1;
    return true;
  });

  // --- Update & draw floating texts ---
  floats = floats.filter(f => {
    f.y    += f.vy;
    f.life -= 0.025;
    if (f.life <= 0) return false;

    ctx.globalAlpha = f.life;
    ctx.font        = `bold ${18 + (1 - f.life) * 4}px 'Fredoka One', cursive`;
    ctx.fillStyle   = f.pts > 0 ? '#F3A600' : '#FF6B6B';
    ctx.textAlign   = 'center';
    ctx.shadowBlur  = 8;
    ctx.shadowColor = f.pts > 0 ? '#FFD700' : '#FF6B6B';
    ctx.fillText(f.pts > 0 ? `+${f.pts}` : '💔', f.x, f.y);
    ctx.shadowBlur  = 0;
    ctx.globalAlpha = 1;
    return true;
  });

  drawBasket();

  animId = requestAnimationFrame(loop);
}

// ════════════════════════════════════════════════
//  START GAME
// ════════════════════════════════════════════════
function startGame() {
  ov.style.display = 'none';
  init();
  running = true;
  loop();
}

// ════════════════════════════════════════════════
//  END GAME
// ════════════════════════════════════════════════
function endGame() {
  running = false;
  cancelAnimationFrame(animId);

  const medal = score >= 200 ? '🥇' : score >= 100 ? '🥈' : score >= 50 ? '🥉' : '⭐';

  ov.innerHTML = `
    <div class="ot">Game Over! 💫</div>
    <div style="text-align:center">
      <div style="font-size:.9rem;color:#5D6D7E;font-weight:700;margin-bottom:4px">
        Your Score
      </div>
      <div class="obig">${medal} ${score}</div>
      <div style="font-size:.88rem;color:#5D6D7E;margin-top:4px">
        Level reached: <strong style="color:#2980B9">${level}</strong>
      </div>
    </div>
    <button class="bagain" onclick="startGame()">🔄 Play Again</button>
  `;
  ov.style.display = 'flex';
}

// ════════════════════════════════════════════════
//  INPUT — KEYBOARD
// ════════════════════════════════════════════════
document.addEventListener('keydown', e => {
  keys[e.key] = true;
  if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
});

document.addEventListener('keyup', e => {
  keys[e.key] = false;
});

// ════════════════════════════════════════════════
//  INPUT — MOUSE
// ════════════════════════════════════════════════
cv.addEventListener('mousemove', e => {
  if (!running) return;
  const rect = cv.getBoundingClientRect();
  const cx   = (e.clientX - rect.left) * (W / rect.width);
  basket.x   = Math.max(0, Math.min(W - basket.w, cx - basket.w / 2));
});

// ════════════════════════════════════════════════
//  INPUT — TOUCH
// ════════════════════════════════════════════════
cv.addEventListener('touchstart', e => {
  const rect = cv.getBoundingClientRect();
  lx = (e.touches[0].clientX - rect.left) * (W / rect.width);
}, { passive: true });

cv.addEventListener('touchmove', e => {
  if (!running) return;
  const rect = cv.getBoundingClientRect();
  const cx   = (e.touches[0].clientX - rect.left) * (W / rect.width);
  if (lx !== null) {
    basket.x = Math.max(0, Math.min(W - basket.w, basket.x + (cx - lx) * 0.85));
  }
  lx = cx;
  e.preventDefault();
}, { passive: false });
