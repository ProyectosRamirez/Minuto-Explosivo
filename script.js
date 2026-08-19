const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const uiOverlay = document.getElementById('ui-overlay');
const statusText = document.getElementById('status-text');
const restartBtn = document.getElementById('restart-btn');

// Carga de Recursos (Imágenes)
const assets = {
  bg: new Image(),
  player: new Image(),
  rival: new Image(),
  bomb: new Image()
};

// Rutas de imágenes
assets.bg.src = 'gordon-wang-pirate-after.jpg';
assets.player.src = 'zombi2.png';
assets.rival.src = 'rival.png';
assets.bomb.src = 'boom.png';

// Estado del juego
let isGameRunning = false;
let timer = 0;
let explosionTime = 0;

// Configuración general
const game = {
  width: 400,
  height: 700
};

// Objeto Jugador
const player = {
  x: 200,
  y: 550,
  prevX: 200,
  prevY: 550,
  vx: 0,
  vy: 0,
  radius: 38,
  isDragging: false
};

// Objeto Rival / Bot
const rival = {
  x: 200,
  y: 150,
  prevX: 200,
  prevY: 150,
  vx: 0,
  vy: 0,
  radius: 38,
  speed: 4.5
};

// Objeto Bomba
const bomb = {
  x: 200,
  y: 350,
  vx: 0,
  vy: 0,
  radius: 25,
  friction: 0.985
};

function resizeCanvas() {
  canvas.width = game.width;
  canvas.height = game.height;
}

// Inicialización / Reinicio de la partida
function initGame() {
  player.x = game.width / 2;
  player.y = game.height * 0.75;
  player.prevX = player.x;
  player.prevY = player.y;
  player.vx = 0;
  player.vy = 0;

  rival.x = game.width / 2;
  rival.y = game.height * 0.25;
  rival.prevX = rival.x;
  rival.prevY = rival.y;
  rival.vx = 0;
  rival.vy = 0;

  bomb.x = game.width / 2;
  bomb.y = game.height / 2;
  bomb.vx = 0;
  bomb.vy = 0;

  explosionTime = Math.floor(Math.random() * 600) + 600;
  timer = 0;

  isGameRunning = true;
  uiOverlay.classList.add('hidden');
}

// Lógica de Movimiento del Rival (Bot inteligente antiatascos)
function updateRival() {
  rival.prevX = rival.x;
  rival.prevY = rival.y;

  let targetX = bomb.x;
  let targetY = bomb.y;

  if (bomb.y > game.height / 2) {
    targetX = game.width / 2;
    targetY = game.height * 0.25;
  } else {
    if (bomb.y < rival.radius * 1.5) {
      targetY = bomb.y + rival.radius * 1.2;
      targetX = bomb.x;
    }
  }

  let dx = targetX - rival.x;
  let dy = targetY - rival.y;
  let dist = Math.hypot(dx, dy);

  if (dist > 3) {
    rival.x += (dx / dist) * rival.speed;
    rival.y += (dy / dist) * rival.speed;
  }

  rival.x = Math.max(rival.radius, Math.min(game.width - rival.radius, rival.x));
  rival.y = Math.max(rival.radius, Math.min(game.height / 2 - rival.radius, rival.y));

  rival.vx = rival.x - rival.prevX;
  rival.vy = rival.y - rival.prevY;
}

// Lógica de Movimiento y Física de la Bomba (Esquinas Inclinadas Invisibles)
function updateBomb() {
  bomb.x += bomb.vx;
  bomb.y += bomb.vy;

  bomb.vx *= bomb.friction;
  bomb.vy *= bomb.friction;

  if (Math.abs(bomb.vx) < 0.05) bomb.vx = 0;
  if (Math.abs(bomb.vy) < 0.05) bomb.vy = 0;

  const corner = 60;

  // --- REBOTES EN DIAGONALES DE ESQUINAS ---
  if (bomb.x + bomb.y < corner + bomb.radius) {
    bomb.x = (corner + bomb.radius) - bomb.y;
    bomb.vx = Math.abs(bomb.vx) + 3;
    bomb.vy = Math.abs(bomb.vy) + 3;
  }
  else if ((game.width - bomb.x) + bomb.y < corner + bomb.radius) {
    bomb.x = game.width - ((corner + bomb.radius) - bomb.y);
    bomb.vx = -(Math.abs(bomb.vx) + 3);
    bomb.vy = Math.abs(bomb.vy) + 3;
  }
  else if (bomb.x + (game.height - bomb.y) < corner + bomb.radius) {
    bomb.x = (corner + bomb.radius) - (game.height - bomb.y);
    bomb.vx = Math.abs(bomb.vx) + 3;
    bomb.vy = -(Math.abs(bomb.vy) + 3);
  }
  else if ((game.width - bomb.x) + (game.height - bomb.y) < corner + bomb.radius) {
    bomb.x = game.width - ((corner + bomb.radius) - (game.height - bomb.y));
    bomb.vx = -(Math.abs(bomb.vx) + 3);
    bomb.vy = -(Math.abs(bomb.vy) + 3);
  }
  // --- REBOTES EN PAREDES RECTAS NORMALES ---
  else {
    if (bomb.x - bomb.radius < 0) {
      bomb.x = bomb.radius;
      bomb.vx *= -0.85;
    } else if (bomb.x + bomb.radius > game.width) {
      bomb.x = game.width - bomb.radius;
      bomb.vx *= -0.85;
    }

    if (bomb.y - bomb.radius < 0) {
      bomb.y = bomb.radius;
      bomb.vy *= -0.85;
    } else if (bomb.y + bomb.radius > game.height) {
      bomb.y = game.height - bomb.radius;
      bomb.vy *= -0.85;
    }
  }

  handleCollision(player);
  handleCollision(rival);
}

// Detección y Respuesta de Colisiones
function handleCollision(entity) {
  let dx = bomb.x - entity.x;
  let dy = bomb.y - entity.y;
  let dist = Math.hypot(dx, dy);
  let minDist = bomb.radius + entity.radius;

  if (dist < minDist) {
    let angle = Math.atan2(dy, dx);

    if (dist === 0) {
      angle = Math.random() * Math.PI * 2;
      dist = 0.1;
    }

    bomb.x = entity.x + Math.cos(angle) * (minDist + 1);
    bomb.y = entity.y + Math.sin(angle) * (minDist + 1);

    let impactSpeed = Math.hypot(entity.vx, entity.vy);
    let baseForce = 4.0;
    let impulseFactor = 1.2;
    let totalSpeed = baseForce + (impactSpeed * impulseFactor);

    if (entity === rival && bomb.y < 100) {
      angle = Math.PI / 2;
      totalSpeed = Math.max(totalSpeed, 7);
    }

    totalSpeed = Math.min(totalSpeed, 18);

    bomb.vx = Math.cos(angle) * totalSpeed;
    bomb.vy = Math.sin(angle) * totalSpeed;
  }
}

function checkExplosion() {
  timer++;
  if (timer >= explosionTime) {
    isGameRunning = false;
    
    if (bomb.y > game.height / 2) {
      statusText.textContent = "¡Explotó en tu campo! Perdiste 💥";
    } else {
      statusText.textContent = "¡Explotó en el campo rival! ¡Ganaste! 🎉";
    }
    
    restartBtn.textContent = "Jugar de nuevo";
    uiOverlay.classList.remove('hidden');
  }
}

function draw() {
  if (assets.bg.complete && assets.bg.naturalWidth !== 0) {
    ctx.drawImage(assets.bg, 0, 0, game.width, game.height);
  } else {
    ctx.fillStyle = '#2e8b57';
    ctx.fillRect(0, 0, game.width, game.height);
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = 4;

  // Línea Central
  ctx.beginPath();
  ctx.moveTo(0, game.height / 2);
  ctx.lineTo(game.width, game.height / 2);
  ctx.stroke();

  // Círculo Central
  ctx.beginPath();
  ctx.arc(game.width / 2, game.height / 2, 50, 0, Math.PI * 2);
  ctx.stroke();

  drawEntity(player, assets.player, '#3498db');
  drawEntity(rival, assets.rival, '#e74c3c');
  drawEntity(bomb, assets.bomb, '#f1c40f');
}

function drawEntity(entity, img, fallbackColor) {
  if (img.complete && img.naturalWidth !== 0) {
    ctx.drawImage(
      img,
      entity.x - entity.radius,
      entity.y - entity.radius,
      entity.radius * 2,
      entity.radius * 2
    );
  } else {
    ctx.beginPath();
    ctx.arc(entity.x, entity.y, entity.radius, 0, Math.PI * 2);
    ctx.fillStyle = fallbackColor;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function gameLoop() {
  if (isGameRunning) {
    updateRival();
    updateBomb();
    checkExplosion();
  }
  draw();
  requestAnimationFrame(gameLoop);
}

function getCanvasCoordinates(e) {
  const rect = canvas.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;

  const scaleX = game.width / rect.width;
  const scaleY = game.height / rect.height;

  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY
  };
}

function handleStart(e) {
  if (!isGameRunning) return;
  const coords = getCanvasCoordinates(e);
  let dist = Math.hypot(coords.x - player.x, coords.y - player.y);

  if (dist < player.radius * 1.5) {
    player.isDragging = true;
    player.prevX = player.x;
    player.prevY = player.y;
  }
}

function handleMove(e) {
  if (!player.isDragging || !isGameRunning) return;
  e.preventDefault();

  const coords = getCanvasCoordinates(e);

  player.prevX = player.x;
  player.prevY = player.y;

  player.x = Math.max(player.radius, Math.min(game.width - player.radius, coords.x));
  player.y = Math.max(game.height / 2 + player.radius, Math.min(game.height - player.radius, coords.y));

  player.vx = player.x - player.prevX;
  player.vy = player.y - player.prevY;
}

function handleEnd() {
  player.isDragging = false;
  player.vx = 0;
  player.vy = 0;
}


canvas.addEventListener('mousedown', handleStart);
window.addEventListener('mousemove', handleMove);
window.addEventListener('mouseup', handleEnd);

canvas.addEventListener('touchstart', handleStart, { passive: false });
window.addEventListener('touchmove', handleMove, { passive: false });
window.addEventListener('touchend', handleEnd);

restartBtn.addEventListener('click', initGame);

resizeCanvas();
gameLoop();

// Cargar imagen guardada desde la tienda (o usar zombi2.png por defecto)
const playerSprite = localStorage.getItem('playerCharacter') || 'zombi2.png';

assets.bg.src = 'gordon-wang-pirate-after.jpg';
assets.player.src = playerSprite; // <--- Toma el elegido en la tienda
assets.rival.src = 'rival.png';
assets.bomb.src = 'boom.png';