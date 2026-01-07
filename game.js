"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const comboEl = document.getElementById("combo");
const livesEl = document.getElementById("lives");
const statusEl = document.getElementById("status");

const state = {
  mode: "splash",
  timer: 0,
  score: 0,
  combo: 1,
  lives: 3,
  lastHit: 0,
  dashCooldown: 0,
  lastPickup: 0,
  player: {
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: 26,
    speed: 3.2,
    vx: 0,
    vy: 0,
    facing: 1,
  },
  patties: [],
  plankton: [],
  bubbles: [],
};

const input = {
  left: false,
  right: false,
  up: false,
  down: false,
  dash: false,
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const randomBetween = (min, max) => min + Math.random() * (max - min);

const addBubble = () => {
  state.bubbles.push({
    x: randomBetween(0, canvas.width),
    y: canvas.height + randomBetween(0, 120),
    radius: randomBetween(4, 12),
    speed: randomBetween(0.6, 1.6),
    alpha: randomBetween(0.2, 0.6),
  });
};

const spawnPatty = () => {
  state.patties.push({
    x: randomBetween(60, canvas.width - 60),
    y: randomBetween(80, canvas.height - 80),
    radius: 16,
    spin: randomBetween(0, Math.PI * 2),
  });
};

const spawnPlankton = () => {
  state.plankton.push({
    x: randomBetween(50, canvas.width - 50),
    y: randomBetween(50, canvas.height - 50),
    radius: 18,
    vx: randomBetween(-1.6, 1.6),
    vy: randomBetween(-1.6, 1.6),
  });
};

const resetGame = () => {
  state.score = 0;
  state.combo = 1;
  state.lives = 3;
  state.lastHit = 0;
  state.lastPickup = 0;
  state.dashCooldown = 0;
  state.player.x = canvas.width / 2;
  state.player.y = canvas.height / 2;
  state.player.vx = 0;
  state.player.vy = 0;
  state.patties = [];
  state.plankton = [];
  state.bubbles = [];
  for (let i = 0; i < 18; i += 1) {
    addBubble();
  }
  for (let i = 0; i < 6; i += 1) {
    spawnPatty();
  }
  for (let i = 0; i < 3; i += 1) {
    spawnPlankton();
  }
};

const setMode = (mode) => {
  state.mode = mode;
  state.timer = 0;
  if (mode === "splash") {
    statusEl.textContent = "ABOBA GAMES представляет";
  }
  if (mode === "intro") {
    statusEl.textContent = "Жми пробел для старта!";
  }
  if (mode === "playing") {
    statusEl.textContent = "Собирай котлеты!";
  }
  if (mode === "gameover") {
    statusEl.textContent = "Игра окончена! Жми Enter";
  }
};

const handleKey = (event, pressed) => {
  switch (event.code) {
    case "ArrowLeft":
    case "KeyA":
      input.left = pressed;
      break;
    case "ArrowRight":
    case "KeyD":
      input.right = pressed;
      break;
    case "ArrowUp":
    case "KeyW":
      input.up = pressed;
      break;
    case "ArrowDown":
    case "KeyS":
      input.down = pressed;
      break;
    case "Space":
      input.dash = pressed;
      if (!pressed && state.mode === "intro") {
        setMode("playing");
      }
      break;
    case "Enter":
      if (pressed && state.mode === "gameover") {
        resetGame();
        setMode("playing");
      }
      break;
    default:
      break;
  }
};

window.addEventListener("keydown", (event) => handleKey(event, true));
window.addEventListener("keyup", (event) => handleKey(event, false));

const updatePlayer = (delta) => {
  const speedBoost = input.dash && state.dashCooldown <= 0 ? 2.2 : 1;
  if (input.dash && state.dashCooldown <= 0) {
    state.dashCooldown = 1400;
  }

  const targetX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const targetY = (input.down ? 1 : 0) - (input.up ? 1 : 0);

  state.player.vx = targetX * state.player.speed * speedBoost;
  state.player.vy = targetY * state.player.speed * speedBoost;

  if (targetX !== 0) {
    state.player.facing = targetX;
  }

  state.player.x = clamp(state.player.x + state.player.vx * delta, state.player.radius, canvas.width - state.player.radius);
  state.player.y = clamp(state.player.y + state.player.vy * delta, state.player.radius, canvas.height - state.player.radius);
};

const updatePatty = (delta) => {
  state.patties.forEach((patty) => {
    patty.spin += delta * 2;
  });
};

const updatePlankton = (delta) => {
  state.plankton.forEach((enemy) => {
    enemy.x += enemy.vx * delta * 60;
    enemy.y += enemy.vy * delta * 60;

    if (enemy.x < enemy.radius || enemy.x > canvas.width - enemy.radius) {
      enemy.vx *= -1;
    }
    if (enemy.y < enemy.radius || enemy.y > canvas.height - enemy.radius) {
      enemy.vy *= -1;
    }
  });
};

const updateBubbles = (delta) => {
  state.bubbles.forEach((bubble) => {
    bubble.y -= bubble.speed * delta * 60;
  });
  state.bubbles = state.bubbles.filter((bubble) => bubble.y + bubble.radius > 0);
  if (state.bubbles.length < 24) {
    addBubble();
  }
};

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const handleCollisions = () => {
  state.patties = state.patties.filter((patty) => {
    if (distance(state.player, patty) < state.player.radius + patty.radius) {
      state.score += 10 * state.combo;
      state.combo = Math.min(state.combo + 0.1, 3);
      state.lastPickup = performance.now();
      spawnPatty();
      return false;
    }
    return true;
  });

  state.plankton.forEach((enemy) => {
    if (distance(state.player, enemy) < state.player.radius + enemy.radius) {
      if (performance.now() - state.lastHit > 900) {
        state.lives -= 1;
        state.combo = 1;
        state.lastHit = performance.now();
        enemy.vx *= -1;
        enemy.vy *= -1;
      }
    }
  });

  if (state.lives <= 0) {
    setMode("gameover");
  }
};

const drawBackground = () => {
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
  state.bubbles.forEach((bubble) => {
    ctx.beginPath();
    ctx.globalAlpha = bubble.alpha;
    ctx.arc(bubble.x, bubble.y, bubble.radius, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 80 + i * 70);
    ctx.quadraticCurveTo(canvas.width / 2, 30 + i * 70, canvas.width, 90 + i * 70);
    ctx.stroke();
  }
  ctx.restore();
};

const drawSpongeBob = () => {
  const { x, y, radius } = state.player;
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = "#ffd74f";
  ctx.strokeStyle = "#f0b000";
  ctx.lineWidth = 3;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  ctx.strokeRect(-radius, -radius, radius * 2, radius * 2);

  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(-10, -6, 8, 0, Math.PI * 2);
  ctx.arc(10, -6, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1e4f7f";
  ctx.beginPath();
  ctx.arc(-10, -6, 4, 0, Math.PI * 2);
  ctx.arc(10, -6, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#5b2c12";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, 8);
  ctx.quadraticCurveTo(0, 16, 10, 8);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(-12, 12, 8, 6);
  ctx.fillRect(4, 12, 8, 6);

  ctx.restore();
};

const drawPatty = (patty) => {
  ctx.save();
  ctx.translate(patty.x, patty.y);
  ctx.rotate(patty.spin);
  ctx.fillStyle = "#b56a2a";
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffcc4d";
  ctx.fillRect(-16, -2, 32, 4);
  ctx.restore();
};

const drawPlankton = (enemy) => {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.fillStyle = "#1f8a42";
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0f5b28";
  ctx.fillRect(-2, -26, 4, 12);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(0, -4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

const drawOverlay = () => {
  if (state.mode === "splash") {
    ctx.save();
    ctx.fillStyle = "rgba(0, 40, 60, 0.5)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 48px 'Segoe UI', sans-serif";
    ctx.fillText("ABOBA GAMES", canvas.width / 2 - 170, canvas.height / 2 - 10);
    ctx.font = "20px 'Segoe UI', sans-serif";
    ctx.fillText("представляет", canvas.width / 2 - 70, canvas.height / 2 + 28);
    ctx.restore();
  }

  if (state.mode === "intro") {
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    ctx.fillRect(160, 160, canvas.width - 320, 200);
    ctx.fillStyle = "#1e4f7f";
    ctx.font = "bold 30px 'Segoe UI', sans-serif";
    ctx.fillText("Готов к погружению?", canvas.width / 2 - 170, 230);
    ctx.font = "20px 'Segoe UI', sans-serif";
    ctx.fillText("Нажми пробел, чтобы начать!", canvas.width / 2 - 170, 270);
    ctx.restore();
  }

  if (state.mode === "gameover") {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 36px 'Segoe UI', sans-serif";
    ctx.fillText("Планктон победил...", canvas.width / 2 - 170, canvas.height / 2 - 10);
    ctx.font = "22px 'Segoe UI', sans-serif";
    ctx.fillText("Твои очки: " + state.score, canvas.width / 2 - 90, canvas.height / 2 + 30);
    ctx.fillText("Нажми Enter, чтобы сыграть ещё", canvas.width / 2 - 170, canvas.height / 2 + 70);
    ctx.restore();
  }
};

const updateHUD = () => {
  scoreEl.textContent = state.score.toFixed(0);
  comboEl.textContent = `x${state.combo.toFixed(1)}`;
  livesEl.textContent = state.lives.toString();
};

let lastTime = performance.now();

const tick = (time) => {
  const delta = Math.min((time - lastTime) / 1000, 0.05);
  lastTime = time;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground();

  if (state.mode === "splash") {
    state.timer += delta * 1000;
    if (state.timer > 2000) {
      setMode("intro");
    }
  }

  if (state.mode === "intro" || state.mode === "playing") {
    updateBubbles(delta);
  }

  if (state.mode === "playing") {
    state.dashCooldown = Math.max(state.dashCooldown - delta * 1000, 0);
    updatePlayer(delta * 60);
    updatePatty(delta);
    updatePlankton(delta);
    handleCollisions();
  }

  state.patties.forEach(drawPatty);
  state.plankton.forEach(drawPlankton);
  drawSpongeBob();
  drawOverlay();

  updateHUD();
  requestAnimationFrame(tick);
};

resetGame();
setMode("splash");
requestAnimationFrame(tick);
