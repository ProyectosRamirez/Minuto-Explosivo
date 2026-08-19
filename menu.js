const playBtn = document.getElementById('play-btn');
const shopBtn = document.getElementById('shop-btn');
const closeShopBtn = document.getElementById('close-shop-btn');
const shopModal = document.getElementById('shop-modal');
const selectedImg = document.getElementById('selected-character-img');
const characterCards = document.querySelectorAll('.card-item');

// Cargar personaje guardado al abrir el menú
let savedCharacter = localStorage.getItem('playerCharacter') || 'zombi2.png';
selectedImg.src = savedCharacter;

// Abrir y Cerrar Tienda
shopBtn.addEventListener('click', () => shopModal.classList.remove('hidden'));
closeShopBtn.addEventListener('click', () => shopModal.classList.add('hidden'));

// Selección de Personajes en la Tienda
characterCards.forEach(card => {
  const imgSrc = card.getAttribute('data-src');
  const btn = card.querySelector('.select-btn');

  if (imgSrc === savedCharacter) {
    card.classList.add('active');
    btn.textContent = 'Equipado';
  } else {
    card.classList.remove('active');
    btn.textContent = 'Equipar';
  }

  card.addEventListener('click', () => {
    // Desmarcar anteriores
    characterCards.forEach(c => {
      c.classList.remove('active');
      c.querySelector('.select-btn').textContent = 'Equipar';
    });

    // Marcar seleccionado
    card.classList.add('active');
    btn.textContent = 'Equipado';
    
    // Guardar selección
    selectedImg.src = imgSrc;
    localStorage.setItem('playerCharacter', imgSrc);
  });
});

// Ir al juego
playBtn.addEventListener('click', () => {
  window.location.href = 'index.html';
});