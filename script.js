const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const uiOverlay = document.getElementById('ui-overlay');
const statusText = document.getElementById('status-text');
const restartBtn = document.getElementById('restart-btn');

// Cargar selecciones de personajes desde localStorage
const p1Sprite = localStorage.getItem('player1Character') || 'zombi2.png';
const p2Sprite = localStorage.getItem('player2Character') || 'rival.png';

// Carga de Recursos (Imágenes)
const assets = {
  bg: new Image(),
  player1: new Image(),
  player2: new Image(),
  bomb: new Image()
};

// Rutas de imágenes
assets.bg.src = 'gordon-wang-pirate-after.jpg';
assets.player1.src = p1Sprite;
assets.player2.src = p2Sprite;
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

// Objeto Jugador 1 (Campo Inferior)
const player1 = {
  x: 200,
  y: 550,
  prevX: 200,
  prevY: 550,
  vx: 0,
  vy: 0,
  radius: 38,
  touchId: null
};

// Objeto Jugador 2 (Campo Superior)
const player2 = {
  x: 200,
  y: 150,
  prevX: 200,
  prevY: 150,
  vx: 0,
  vy: 0,
  radius: 38,
  touchId: null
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
  player1.x = game.width / 2;
  player1.y = game.height * 0.75;
  player1.prevX = player1.x;
  player1.prevY = player1.y;
  player1.vx = 0;
  player1.vy = 0;
  player1.touchId = null;

  player2.x = game.width / 2;
  player2.y = game.height * 0.25;
  player2.prevX = player2.x;
  player2.prevY = player2.y;
  player2.vx = 0;
  player2.vy = 0;
  player2.touchId = null;

  bomb.x = game.width / 2;
  bomb.y = game.height / 2;
  bomb.vx = 0;
  bomb.vy = 0;

  explosionTime = Math.floor(Math.random() * 600) + 600;
  timer = 0;

  isGameRunning = true;
  uiOverlay.classList.add('hidden');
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

  handleCollision(player1);
  handleCollision(player2);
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
    let totalSpeed = Math.min(baseForce + (impactSpeed * impulseFactor), 18);

    bomb.vx = Math.cos(angle) * totalSpeed;
    bomb.vy = Math.sin(angle) * totalSpeed;
  }
}

function checkExplosion() {
  timer++;
  if (timer >= explosionTime) {
    isGameRunning = false;
    
    if (bomb.y > game.height / 2) {
      statusText.textContent = "¡Explotó en el campo de J1! Gana Jugador 2 🎉";
    } else {
      statusText.textContent = "¡Explotó en el campo de J2! Gana Jugador 1 🎉";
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

  drawEntity(player1, assets.player1, '#3498db');
  drawEntity(player2, assets.player2, '#e74c3c');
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
    updateBomb();
    checkExplosion();
  }
  draw();
  requestAnimationFrame(gameLoop);
}

function getCanvasCoordinates(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = game.width / rect.width;
  const scaleY = game.height / rect.height;

  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY
  };
}

// --- CONTROLES MULTITÁCTILES (MULTITOUCH) PARA 2 JUGADORES ---
function handleTouchStart(e) {
  if (!isGameRunning) return;
  e.preventDefault();

  for (let i = 0; i < e.changedTouches.length; i++) {
    const touch = e.changedTouches[i];
    const coords = getCanvasCoordinates(touch.clientX, touch.clientY);

    // Asignar al Jugador 1 (Parte Inferior)
    if (coords.y > game.height / 2 && player1.touchId === null) {
      let dist = Math.hypot(coords.x - player1.x, coords.y - player1.y);
      if (dist < player1.radius * 2) {
        player1.touchId = touch.identifier;
      }
    }

    // Asignar al Jugador 2 (Parte Superior)
    if (coords.y <= game.height / 2 && player2.touchId === null) {
      let dist = Math.hypot(coords.x - player2.x, coords.y - player2.y);
      if (dist < player2.radius * 2) {
        player2.touchId = touch.identifier;
      }
    }
  }
}

function handleTouchMove(e) {
  if (!isGameRunning) return;
  e.preventDefault();

  for (let i = 0; i < e.changedTouches.length; i++) {
    const touch = e.changedTouches[i];
    const coords = getCanvasCoordinates(touch.clientX, touch.clientY);

    // Mover Jugador 1
    if (touch.identifier === player1.touchId) {
      player1.prevX = player1.x;
      player1.prevY = player1.y;
      player1.x = Math.max(player1.radius, Math.min(game.width - player1.radius, coords.x));
      player1.y = Math.max(game.height / 2 + player1.radius, Math.min(game.height - player1.radius, coords.y));
      player1.vx = player1.x - player1.prevX;
      player1.vy = player1.y - player1.prevY;
    }

    // Mover Jugador 2
    if (touch.identifier === player2.touchId) {
      player2.prevX = player2.x;
      player2.prevY = player2.y;
      player2.x = Math.max(player2.radius, Math.min(game.width - player2.radius, coords.x));
      player2.y = Math.max(player2.radius, Math.min(game.height / 2 - player2.radius, coords.y));
      player2.vx = player2.x - player2.prevX;
      player2.vy = player2.y - player2.prevY;
    }
  }
}

function handleTouchEnd(e) {
  for (let i = 0; i < e.changedTouches.length; i++) {
    const touch = e.changedTouches[i];
    if (touch.identifier === player1.touchId) {
      player1.touchId = null;
      player1.vx = 0; 
      player1.vy = 0;
    }
    if (touch.identifier === player2.touchId) {
      player2.touchId = null;
      player2.vx = 0; 
      player2.vy = 0;
    }
  }
}

canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
window.addEventListener('touchmove', handleTouchMove, { passive: false });
window.addEventListener('touchend', handleTouchEnd);

restartBtn.addEventListener('click', initGame);

resizeCanvas();
gameLoop();
