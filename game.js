// ── Canvas setup ─────────────────────────────────────────────────────────────
const canvas  = document.getElementById('gameCanvas');
const ctx     = canvas.getContext('2d');

const GRID      = 20;       // cells
const CELL      = canvas.width / GRID;  // px per cell

// ── DOM refs ──────────────────────────────────────────────────────────────────
const scoreEl       = document.getElementById('score');
const highScoreEl   = document.getElementById('highScore');
const levelEl       = document.getElementById('level');
const finalScoreEl  = document.getElementById('finalScore');
const newBestMsg    = document.getElementById('newBestMsg');

const startScreen   = document.getElementById('startScreen');
const gameOverScreen= document.getElementById('gameOverScreen');
const pauseScreen   = document.getElementById('pauseScreen');

const startBtn      = document.getElementById('startBtn');
const restartBtn    = document.getElementById('restartBtn');

// Mobile buttons
const upBtn    = document.getElementById('upBtn');
const downBtn  = document.getElementById('downBtn');
const leftBtn  = document.getElementById('leftBtn');
const rightBtn = document.getElementById('rightBtn');

// ── Game state ────────────────────────────────────────────────────────────────
let snake, direction, nextDirection, food, specialFood;
let score, highScore, level, speed;
let gameLoop, running, paused;
let foodEaten, specialFoodTimer;

const SPEEDS = [150, 130, 110, 90, 75, 60]; // ms per tick per level

// ── Init / Reset ──────────────────────────────────────────────────────────────
function initGame() {
  snake         = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
  direction     = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score         = 0;
  level         = 1;
  speed         = SPEEDS[0];
  foodEaten     = 0;
  specialFood   = null;
  specialFoodTimer = 0;
  running       = true;
  paused        = false;

  highScore = parseInt(localStorage.getItem('snakeHighScore')) || 0;
  highScoreEl.textContent = highScore;

  updateHUD();
  spawnFood();
}

// ── HUD ───────────────────────────────────────────────────────────────────────
function updateHUD() {
  scoreEl.textContent     = score;
  highScoreEl.textContent = highScore;
  levelEl.textContent     = level;
}

// ── Food ──────────────────────────────────────────────────────────────────────
function randomCell() {
  return {
    x: Math.floor(Math.random() * GRID),
    y: Math.floor(Math.random() * GRID)
  };
}

function isOnSnake(pos) {
  return snake.some(s => s.x === pos.x && s.y === pos.y);
}

function spawnFood() {
  let pos;
  do { pos = randomCell(); } while (isOnSnake(pos));
  food = pos;
}

function spawnSpecialFood() {
  let pos;
  do { pos = randomCell(); } while (isOnSnake(pos) || (pos.x === food.x && pos.y === food.y));
  specialFood = pos;
  specialFoodTimer = 80; // ticks before it disappears
}

// ── Core game tick ────────────────────────────────────────────────────────────
function tick() {
  if (!running || paused) return;

  direction = { ...nextDirection };

  const head = {
    x: (snake[0].x + direction.x + GRID) % GRID,
    y: (snake[0].y + direction.y + GRID) % GRID
  };

  // Wall collision (no wrap — game over on wall hit)
  if (
    head.x < 0 || head.x >= GRID ||
    head.y < 0 || head.y >= GRID
  ) {
    endGame();
    return;
  }

  // Self collision
  if (snake.some(s => s.x === head.x && s.y === head.y)) {
    endGame();
    return;
  }

  snake.unshift(head);

  let ate = false;

  // Normal food
  if (head.x === food.x && head.y === food.y) {
    score += level * 10;
    foodEaten++;
    ate = true;
    spawnFood();

    // Spawn special food every 5 normal foods
    if (foodEaten % 5 === 0 && !specialFood) {
      spawnSpecialFood();
    }

    // Level up every 7 foods
    if (foodEaten % 7 === 0 && level < SPEEDS.length) {
      level++;
      speed = SPEEDS[level - 1];
      restartLoop();
    }

    updateHUD();
  }

  // Special food (worth 3x)
  if (specialFood && head.x === specialFood.x && head.y === specialFood.y) {
    score += level * 30;
    ate = true;
    specialFood = null;
    updateHUD();
  }

  if (!ate) snake.pop();

  // Tick special food timer
  if (specialFood) {
    specialFoodTimer--;
    if (specialFoodTimer <= 0) specialFood = null;
  }

  // Update high score live
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('snakeHighScore', highScore);
    updateHUD();
  }

  draw();
}

// ── Drawing ───────────────────────────────────────────────────────────────────
function draw() {
  // Background
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawGrid();
  drawFood();
  if (specialFood) drawSpecialFood();
  drawSnake();
}

function drawGrid() {
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= GRID; i++) {
    ctx.beginPath();
    ctx.moveTo(i * CELL, 0);
    ctx.lineTo(i * CELL, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * CELL);
    ctx.lineTo(canvas.width, i * CELL);
    ctx.stroke();
  }
}

function drawSnake() {
  snake.forEach((seg, i) => {
    const x = seg.x * CELL;
    const y = seg.y * CELL;
    const pad = 1.5;

    if (i === 0) {
      // Head — brighter green
      ctx.fillStyle = '#4ade80';
      roundRect(x + pad, y + pad, CELL - pad * 2, CELL - pad * 2, 5);

      // Eyes
      drawEyes(seg);
    } else {
      // Body — gradient from bright to dark
      const ratio = i / snake.length;
      const g = Math.round(180 - ratio * 100);
      ctx.fillStyle = `rgb(30, ${g}, 60)`;
      roundRect(x + pad, y + pad, CELL - pad * 2, CELL - pad * 2, 4);
    }
  });
}

function drawEyes(head) {
  const x = head.x * CELL;
  const y = head.y * CELL;
  const r = 2.5;

  let eye1, eye2;

  if (direction.x === 1) {        // right
    eye1 = { x: x + CELL - 6, y: y + 5 };
    eye2 = { x: x + CELL - 6, y: y + CELL - 7 };
  } else if (direction.x === -1) { // left
    eye1 = { x: x + 4, y: y + 5 };
    eye2 = { x: x + 4, y: y + CELL - 7 };
  } else if (direction.y === -1) { // up
    eye1 = { x: x + 5,        y: y + 4 };
    eye2 = { x: x + CELL - 7, y: y + 4 };
  } else {                         // down
    eye1 = { x: x + 5,        y: y + CELL - 6 };
    eye2 = { x: x + CELL - 7, y: y + CELL - 6 };
  }

  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.arc(eye1.x, eye1.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(eye2.x, eye2.y, r, 0, Math.PI * 2); ctx.fill();

  // Pupils (white dot)
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(eye1.x + 0.8, eye1.y - 0.8, 1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(eye2.x + 0.8, eye2.y - 0.8, 1, 0, Math.PI * 2); ctx.fill();
}

function drawFood() {
  const x = food.x * CELL + CELL / 2;
  const y = food.y * CELL + CELL / 2;
  const r = CELL / 2 - 3;

  // Glow
  ctx.shadowColor = '#ef4444';
  ctx.shadowBlur  = 12;

  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Shine
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawSpecialFood() {
  const x = specialFood.x * CELL + CELL / 2;
  const y = specialFood.y * CELL + CELL / 2;
  const r = CELL / 2 - 2;

  // Pulse opacity based on timer
  const alpha = specialFoodTimer > 20 ? 1 : (specialFoodTimer / 20);

  ctx.globalAlpha = alpha;
  ctx.shadowColor = '#fbbf24';
  ctx.shadowBlur  = 16;

  // Star shape
  ctx.fillStyle = '#fbbf24';
  drawStar(x, y, 5, r, r * 0.45);

  ctx.shadowBlur  = 0;
  ctx.globalAlpha = 1;
}

function drawStar(cx, cy, spikes, outerR, innerR) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;

  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);

  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(
      cx + Math.cos(rot) * outerR,
      cy + Math.sin(rot) * outerR
    );
    rot += step;
    ctx.lineTo(
      cx + Math.cos(rot) * innerR,
      cy + Math.sin(rot) * innerR
    );
    rot += step;
  }

  ctx.lineTo(cx, cy - outerR);
  ctx.closePath();
  ctx.fill();
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
}

// ── Game flow ─────────────────────────────────────────────────────────────────
function startGame() {
  startScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');
  initGame();
  draw();
  startLoop();
}

function startLoop() {
  clearInterval(gameLoop);
  gameLoop = setInterval(tick, speed);
}

function restartLoop() {
  clearInterval(gameLoop);
  gameLoop = setInterval(tick, speed);
}

function endGame() {
  running = false;
  clearInterval(gameLoop);

  finalScoreEl.textContent = score;

  if (score >= highScore && score > 0) {
    newBestMsg.classList.remove('hidden');
  } else {
    newBestMsg.classList.add('hidden');
  }

  gameOverScreen.classList.remove('hidden');
}

function togglePause() {
  if (!running) return;
  paused = !paused;
  if (paused) {
    pauseScreen.classList.remove('hidden');
  } else {
    pauseScreen.classList.add('hidden');
  }
}

// ── Input ─────────────────────────────────────────────────────────────────────
const DIR = {
  ArrowUp:    { x: 0,  y: -1 },
  ArrowDown:  { x: 0,  y:  1 },
  ArrowLeft:  { x: -1, y:  0 },
  ArrowRight: { x: 1,  y:  0 },
  w: { x: 0,  y: -1 },
  s: { x: 0,  y:  1 },
  a: { x: -1, y:  0 },
  d: { x: 1,  y:  0 },
};

document.addEventListener('keydown', (e) => {
  const newDir = DIR[e.key];

  if (newDir) {
    e.preventDefault();
    // Prevent reversing
    if (newDir.x !== -direction.x || newDir.y !== -direction.y) {
      nextDirection = newDir;
    }
    return;
  }

  if (e.key === 'p' || e.key === 'P' || e.key === ' ') {
    e.preventDefault();
    togglePause();
  }
});

// Mobile D-pad
function mobileDir(dir) {
  if (dir.x !== -direction.x || dir.y !== -direction.y) {
    nextDirection = dir;
  }
}

upBtn.addEventListener('click',    () => mobileDir({ x: 0,  y: -1 }));
downBtn.addEventListener('click',  () => mobileDir({ x: 0,  y:  1 }));
leftBtn.addEventListener('click',  () => mobileDir({ x: -1, y:  0 }));
rightBtn.addEventListener('click', () => mobileDir({ x: 1,  y:  0 }));

// Swipe support
let touchStartX = 0, touchStartY = 0;

canvas.addEventListener('touchstart', (e) => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}, { passive: true });

canvas.addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;

  if (Math.abs(dx) > Math.abs(dy)) {
    mobileDir(dx > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 });
  } else {
    mobileDir(dy > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 });
  }
}, { passive: true });

// ── Button events ─────────────────────────────────────────────────────────────
startBtn.addEventListener('click',   startGame);
restartBtn.addEventListener('click', startGame);

// ── Initial draw ──────────────────────────────────────────────────────────────
(function initialDraw() {
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();
})();
