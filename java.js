// JavaScript corregido y limpio para AutosNova
// - Carrusel
// - Botones
// - Chat local mejorado
// - Modal
// - Correcciones de bugs

(() => {
    // ==============================
    // CONFIGURACIÓN
    // ==============================
    const whatsappNumber = "5210000000000";
    const instagramHandle = "autosnova";
    const mapsQuery = "AutosNova";

    let cars = [];
    const carsFallback = [
        { name: 'Sedán Estelar', image: 'images/sedan.jpg', price: '$9,999', features: ['Eficiente', '5 plazas', 'A/C'] },
        { name: 'SUV Nova', image: 'images/car2.jpg', price: '$18,990', features: ['SUV', '7 plazas', 'Bluetooth'] },
        { name: 'Deportivo Rápido', image: 'images/car3.jpg', price: '$27,500', features: ['Deportivo', '2 plazas', 'Turbo'] },
        { name: 'Híbrido Verde', image: 'images/car4.jpg', price: '$14,200', features: ['Híbrido', '5 plazas', 'Ecológico'] },
        { name: 'Compacto Urbano', image: 'images/car5.jpg', price: '$8,490', features: ['Compacto', '4 plazas', 'Económico'] }
    ];

    // ==============================
    // ELEMENTOS
    // ==============================
    const carousel = document.getElementById('carousel');
    const carouselTrack = document.getElementById('carouselTrack');
    const spinBtn = document.getElementById('spinBtn');
    const autoRotateChk = document.getElementById('autoRotate');
    const whatsappBtn = document.getElementById('whatsappBtn');
    const mapsBtn = document.getElementById('mapsBtn');
    const igBtn = document.getElementById('igBtn');
    const yearEl = document.getElementById('year');

    // Chat elements
    const messagesEl = document.getElementById('messages');
    const sendBtn = document.getElementById('sendBtn');
    const userInput = document.getElementById('userInput');

    // Socket.io (si está disponible)
    let socket = null;
    try { socket = io(); } catch (e) {}

    // ==============================
    // ESTADO
    // ==============================
    let activeIndex = 0;
    let autoRotateInterval = null;
    const autoRotatePeriod = 4000;

    // ==============================
    // CARRUSEL
    // ==============================
    function createCarousel() {
        carouselTrack.innerHTML = '';

        cars.forEach((c, i) => {
            const item = document.createElement('div');
            item.className = 'item';
            item.dataset.index = i;
            item.innerHTML = `
                <img src="${c.image}" alt="${c.name}" onerror="this.src='https://via.placeholder.com/800x450?text=Imagen+${i+1}'" />
                <div class='caption'>${c.name}</div>`;
            item.addEventListener('click', () => openCarModal(i));
            carouselTrack.appendChild(item);
        });

        // Dots
        const nav = document.createElement('div');
        nav.className = 'dot-nav';

        cars.forEach((_, i) => {
            const dot = document.createElement('div');
            dot.className = 'dot';
            if (i === 0) dot.classList.add('active');
            dot.addEventListener('click', () => setActive(i));
            nav.appendChild(dot);
        });

        const oldNav = carousel.querySelector('.dot-nav');
        if (oldNav) oldNav.remove();
        carousel.appendChild(nav);
    }

    function setActive(index) {
        if (!cars.length) return;

        const max = cars.length;
        if (index < 0) index = max - 1;
        if (index >= max) index = 0;

        activeIndex = index;
        carouselTrack.style.transform = `translateX(${-100 * index}%)`;

        const dots = carousel.querySelectorAll('.dot');
        dots.forEach(d => d.classList.remove('active'));
        if (dots[index]) dots[index].classList.add('active');
    }

    function spin() {
        if (!cars.length) return;

        let next;
        do { next = Math.floor(Math.random() * cars.length); }
        while (next === activeIndex && cars.length > 1);

        const steps = 14 + Math.floor(Math.random() * 8);
        let step = 0;
        spinBtn.disabled = true;

        const interval = setInterval(() => {
            setActive((activeIndex + 1) % cars.length);
            step++;
            if (step >= steps) {
                clearInterval(interval);
                setActive(next);
                spinBtn.disabled = false;
            }
        }, 100);
    }

    function startAutoRotate() {
        if (autoRotateInterval) clearInterval(autoRotateInterval);
        autoRotateInterval = setInterval(() => {
            setActive((activeIndex + 1) % cars.length);
        }, autoRotatePeriod);
    }

    function stopAutoRotate() {
        if (autoRotateInterval) clearInterval(autoRotateInterval);
        autoRotateInterval = null;
    }

    // ==============================
    // CHAT LOCAL
    // ==============================
    const cannedResponses = [
        '¡Hola! ¿En qué puedo ayudarte con AutosNova?',
        'Tenemos varios modelos disponibles. Dime si buscas ahorro, potencia o espacio familiar.',
        `Puedes ver más fotos en nuestro Instagram @${instagramHandle}.`,
        'Podemos agendar una prueba de manejo. ¿Qué día te conviene?'
    ];

    const normalize = str => str.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

    function localAiRespond(input) {
        const s = normalize(input || "");
        if (!s) return "Por favor escribe algo";

        // Búsqueda por nombre exacto
        const exact = cars.find(car => s.includes(normalize(car.name)));
        if (exact) {
            return `**${exact.name}** - Precio: ${exact.price}\nCaracterísticas: ${exact.features.join(', ')}`;
        }

        // Palabras clave
        if (s.includes('sedan') || s.includes('estelar')) {
            const car = cars.find(c => c.name.includes('Sedán'));
            if (car) return `**${car.name}** - ${car.price}`;
        }
        if (s.includes('suv') || s.includes('nova')) {
            const car = cars.find(c => c.name.includes('SUV'));
            if (car) return `**${car.name}** - ${car.price}`;
        }
        if (s.includes('deportivo') || s.includes('rapido')) {
            const car = cars.find(c => c.name.includes('Deportivo'));
            if (car) return `**${car.name}** - ${car.price}`;
        }
        if (s.includes('hibrido') || s.includes('verde')) {
            const car = cars.find(c => c.name.includes('Híbrido'));
            if (car) return `**${car.name}** - ${car.price}`;
        }
        if (s.includes('compacto') || s.includes('urbano')) {
            const car = cars.find(c => c.name.includes('Compacto'));
            if (car) return `**${car.name}** - ${car.price}`;
        }

        // Preguntas generales
        if (s.includes('precio') || s.includes('cuesta')) return 'Tenemos modelos desde $9,999.';
        if (s.includes('modelos')) return `Disponibles: ${cars.map(c => c.name).join(', ')}`;
        if (s.includes('caracteristicas')) return 'Dime el modelo que te interesa.';
        if (s.includes('horario')) return 'Atención: L-V 9am-6pm, Sábado 10am-4pm.';
        if (s.includes('ubicacion') || s.includes('donde')) return 'Usa el botón de Google Maps para encontrarnos.';
        if (s.includes('instagram')) return `Síguenos en Instagram @${instagramHandle}`;
        if (s.includes('hola')) return '¡Hola! ¿Qué auto te interesa?';
        if (s.includes('gracias')) return '¡Con gusto!';
        if (s.includes('adios')) return '¡Hasta luego!';
        if (s.includes('ahorro')) return 'Recomiendo el Sedán Estelar o el Híbrido Verde.';
        if (s.includes('potencia')) return 'El Deportivo Rápido es el más potente.';
        if (s.includes('familiar') || s.includes('espacio')) return 'El SUV Nova es ideal para familias.';
        if (s.includes('test') || s.includes('prueba')) return 'Podemos agendar una prueba de manejo.';
        if (s.includes('usados')) return 'Solo manejamos autos nuevos, pero podemos recomendar concesionarios.';
        if (s.includes('garantia')) return 'Todos los autos tienen garantía de fábrica.';

        return cannedResponses[Math.floor(Math.random() * cannedResponses.length)];
    }

    function appendMsg(text, who = 'bot') {
        const p = document.createElement('div');
        p.className = `msg ${who}`;
        p.textContent = text;
        messagesEl.appendChild(p);
        messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function sendMessage() {
        const txt = userInput.value.trim();
        if (!txt) return;

        appendMsg(txt, 'user');
        userInput.value = '';

        const reply = localAiRespond(txt);
        appendMsg(reply, 'bot');
    }

    // ==============================
    // MODAL
    // ==============================
    const modal = createModal();

    function createModal() {
        const el = document.createElement('div');
        el.className = 'modal';
        el.innerHTML = `
            <div class='modal-content'>
                <div class='modal-header'>
                    <h3 id='modalTitle'></h3>
                    <button class='modal-close' id='modalClose'>&times;</button>
                </div>
                <div class='modal-body'>
                    <img id='modalImg' />
                    <div class='car-details'>
                        <p id='modalPrice' style='font-weight:700'></p>
                        <ul id='modalFeatures'></ul>
                        <div style='margin-top:1rem'>
                            <button class='btn whatsapp' id='modalWhats'>Contactar</button>
                            <button class='btn' id='modalCloseBtn'>Cerrar</button>
                        </div>
                    </div>
                </div>
            </div>`;

        document.body.appendChild(el);

        el.querySelector('#modalClose').onclick = () => el.style.display = 'none';
        el.querySelector('#modalCloseBtn').onclick = () => el.style.display = 'none';
        el.onclick = e => { if (e.target === el) el.style.display = 'none'; };

        return el;
    }

    function openCarModal(index) {
        const car = cars[index];
        if (!car) return;

        modal.querySelector('#modalTitle').textContent = car.name;
        modal.querySelector('#modalImg').src = car.image;
        modal.querySelector('#modalPrice').textContent = car.price;
        modal.querySelector('#modalFeatures').innerHTML = car.features.map(f => `<li>${f}</li>`).join('');

        modal.querySelector('#modalWhats').onclick = () => {
            const msg = `Hola AutosNova, me interesa el modelo ${car.name}`;
            const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
            window.open(url, '_blank');
        };

        modal.style.display = 'flex';
    }

    // ==============================
    // INICIALIZACIÓN
    // ==============================
    function init() {
        fetch('/api/cars')
            .then(r => r.json())
            .then(list => {
                cars = Array.isArray(list) ? list : carsFallback;
                createCarousel();
                setActive(0);
            })
            .catch(() => {
                cars = carsFallback;
                createCarousel();
                setActive(0);
            });

        spinBtn.onclick = spin;
        autoRotateChk.onchange = e => e.target.checked ? startAutoRotate() : stopAutoRotate();

        whatsappBtn.href = `https://wa.me/${whatsappNumber}?text=Hola%20AutosNova%21`;
        mapsBtn.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`;
        igBtn.href = `https://www.instagram.com/${instagramHandle}`;

        sendBtn.onclick = sendMessage;
        userInput.onkeydown = e => { if (e.key === 'Enter') sendMessage(); };

        yearEl.textContent = new Date().getFullYear();

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') modal.style.display = 'none';
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        const splash = document.getElementById('splash');
        if (splash) {
            setTimeout(() => {
                splash.classList.add('fade-out');
                setTimeout(() => splash.remove(), 650);
            }, 3000);
        }
        init();
    });
})();

// AUTOSNOVA — Código limpio y corregido
// =====================================

// Normalizador (para quitar acentos y comparar mejor)
const normalize = (str) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Obtén referencias con controles de seguridad
const $ = (sel) => document.querySelector(sel);
const topbar = $(".topbar_auto");
const chatbotUI = $(".chatbot-ui_auto");
const messageInput = $(".message-input_auto");
const sendButton = $(".send-button_auto");
const toggleChatbotBtn = $("#toggleChatbotBtn_auto");
const whatsappBtn = $("#floating-wsp_auto");
const splash = $("#splash");
const logoSplash = $("#logoSplash");
const centralLogo = $("#centralLogo");
const topbarLogo = $("#topbarLogo");
const carList = $("#carList_auto");
const siteFooter = $(".site-footer");
const modal = $("#car-modal_auto");
const modalTitle = $(".modal-car-title_auto");
const modalImage = $(".modal-car-image_auto");
const modalDescription = $(".modal-car-description_auto");
const modalSpecList = $(".modal-spec-list_auto");
const modalClose = $(".modal-close_auto");
const cardPrevBtn = $("#cardPrevBtn");
const cardNextBtn = $("#cardNextBtn");
const carCardsContainer = $("#carCardsContainer");
const carCardCount = $("#carCardCount");

let currentCardIndex = 0;
let cars = [];
let autoType = "nuevo";
let blockScroll = false;

// ===========================================
//  SPLASH SCREEN
// ===========================================
if (splash) {
  setTimeout(() => {
    if (logoSplash) logoSplash.style.opacity = "1";
  }, 600);

  setTimeout(() => {
    if (splash) splash.style.opacity = "0";
  }, 2000);

  setTimeout(() => {
    if (splash) splash.style.display = "none";
  }, 2800);
}

// ===========================================
//  TOPBAR SCROLL EFFECT
// ===========================================
window.addEventListener("scroll", () => {
  if (window.scrollY > 100) {
    topbar?.classList.add("scrolled_auto");
    if (centralLogo) centralLogo.style.opacity = "0";
    if (topbarLogo) topbarLogo.style.opacity = "1";
  } else {
    topbar?.classList.remove("scrolled_auto");
    if (centralLogo) centralLogo.style.opacity = "1";
    if (topbarLogo) topbarLogo.style.opacity = "0";
  }
});

// ===========================================
//  INIT
// ===========================================
async function init() {
  await loadAvailableCars();
  setupTypeSelector();
  createChatbotBaseElems();
  setupModal();
  setupCarousel();
}

init();

// ===========================================
//  LOAD CARS
// ===========================================
async function loadAvailableCars() {
  try {
    const resp = await fetch("/api/cars");
    if (!resp.ok) throw new Error("fetch failed");

    const list = await resp.json();
    if (!Array.isArray(list)) throw new Error("invalid-format");

    cars = list;
    renderCarCards(cars);
  } catch (err) {
    console.error("Error cargando autos:", err);
  }
}

// ===========================================
//  TYPE SELECTOR
// ===========================================
function setupTypeSelector() {
  document.querySelectorAll(".type-selector_auto .type-option_auto").forEach((opt) => {
    opt.addEventListener("click", () => {
      document.querySelectorAll(".type-option_auto").forEach((o) => o.classList.remove("active_auto"));
      opt.classList.add("active_auto");
      autoType = opt.getAttribute("data-type");
      applyTypeToCarCards();
    });
  });
}

function applyTypeToCarCards() {
  document.querySelectorAll(".car-card_auto").forEach((card) => {
    const t = card.getAttribute("data-car-type");
    card.style.display = t === autoType ? "flex" : "none";
  });
  currentCardIndex = 0;
  updateCarousel();
}

// ===========================================
//  RENDER CARS
// ===========================================
function renderCarCards(list) {
  if (!carList) return;

  carList.innerHTML = list
    .map((car, idx) => {
      return `
        <div class="car-card_auto" data-car-index="${idx}" data-car-type="${car.type}">
          <img src="${car.imageUrl}" alt="${car.name}" />
          <h3>${car.name}</h3>
          <p>${car.description}</p>
          <button class="more-btn_auto" data-car-index="${idx}">Ver más</button>
        </div>`;
    })
    .join("");

  carList.querySelectorAll(".more-btn_auto").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = btn.getAttribute("data-car-index");
      showCarModal(list[idx]);
    });
  });

  applyTypeToCarCards();
}

// ===========================================
//  MODAL
// ===========================================
function setupModal() {
  if (modalClose) modalClose.addEventListener("click", closeCarModal);
  modal?.querySelector("#modalWhats").addEventListener("click", () => {
    const name = modalTitle?.textContent || "Auto";
    const text = `Hola AutosNova, me interesa el modelo ${name}`;
    const number = whatsappBtn?.getAttribute("href").replace("https://wa.me/", "") || "";
    const url = `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  });
}

function showCarModal(car) {
  if (!modal) return;

  modalTitle.textContent = car.name;
  modalImage.src = car.imageUrl;
  modalDescription.textContent = car.description;

  modalSpecList.innerHTML = car.specs
    .map((s) => `<li><strong>${s.label}:</strong> ${s.value}</li>`)  
    .join("");

  modal.style.display = "flex";
}

function closeCarModal() {
  if (modal) modal.style.display = "none";
}

// ===========================================
//  CAROUSEL
// ===========================================
function setupCarousel() {
  cardPrevBtn?.addEventListener("click", () => moveCarousel(-1));
  cardNextBtn?.addEventListener("click", () => moveCarousel(1));
}

function moveCarousel(dir) {
  const visibleCards = [...document.querySelectorAll(`.car-card_auto[data-car-type="${autoType}"]`)].filter(
    (el) => el.style.display !== "none"
  );

  if (visibleCards.length === 0) return;

  currentCardIndex = Math.max(0, Math.min(currentCardIndex + dir, visibleCards.length - 1));

  visibleCards[currentCardIndex].scrollIntoView({ behavior: "smooth", inline: "center" });
  updateCarousel();
}

function updateCarousel() {
  const visibleCards = [...document.querySelectorAll(`.car-card_auto[data-car-type="${autoType}"]`)].filter(
    (el) => el.style.display !== "none"
  );

  if (!visibleCards.length) return;

  carCardCount.textContent = `${currentCardIndex + 1} / ${visibleCards.length}`;

  cardPrevBtn.disabled = currentCardIndex === 0;
  cardNextBtn.disabled = currentCardIndex === visibleCards.length - 1;
}

// ===========================================
//  CHATBOT
// ===========================================
function createChatbotBaseElems() {
  toggleChatbotBtn?.addEventListener("click", () => {
    chatbotUI?.classList.toggle("active_auto");
    if (chatbotUI.classList.contains("active_auto")) messageInput.focus();
  });

  messageInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendMessage();
  });

  sendButton?.addEventListener("click", sendMessage);

  appendChatbotMessage("Hola 👋, soy el asistente de AUTOSNOVA. ¿Qué deseas saber hoy?", "bot");
}

function sendMessage() {
  const text = messageInput.value.trim();
  if (!text) return;

  appendChatbotMessage(text, "user");
  messageInput.value = "";

  setTimeout(() => appendChatbotMessage(localAiRespond(text), "bot"), 400);
}

function appendChatbotMessage(text, sender) {
  const messages = $(".chatbot-messages_auto");
  if (!messages) return;

  const div = document.createElement("div");
  div.className = `message_auto ${sender}`;
  div.textContent = text;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

// ===========================================
//  AI LOCAL RESPONSES (corregido)
// ===========================================
function localAiRespond(input) {
  const s = normalize(input);

  if (s.includes("hola") || s.includes("buenas")) {
    return "¡Hola! ¿Buscas un auto nuevo o usado? 🚗✨";
  }

  if (s.includes("precio") || s.includes("cuanto cuesta")) {
    return "Los precios varían según el modelo. ¿Qué auto te interesa?";
  }

  if (s.includes("usado") || s.includes("carros usados")) {
    return "Tenemos autos usados en excelente estado. ¿Qué tipo te interesa?";
  }

  // Detectar modelo
  const found = cars.find((car) => normalize(car.name).includes(s));

  if (found) {
    return `El ${found.name} es una excelente opción. ¿Quieres conocer sus especificaciones o ver imágenes?`;
  }

  return "Puedo ayudarte a conocer precios, modelos y especificaciones. ¿Qué deseas saber?";
}
