/* ==========================================================================
   BikeDash — взаємодії лендингу (ЛР12)
   Раніше цей код був у вбудованих <script> в index.html і в
   feedback-form/assets/js/success-modal.js. Винесено в окремий файл, щоб:
   - підключати його з defer (не блокує розбір сторінки);
   - мати змогу ввімкнути суворий Content-Security-Policy (без 'unsafe-inline').
   ========================================================================== */
'use strict';

/* Корінь сайту (абсолютна адреса з «/» в кінці). Сторінки лежать на різній глибині
   (index.html, bikes/index.html, …), тому data.json і vendor/ рахуємо від кореня, а не від сторінки.
   Скрипт лежить у js/, отже корінь — на рівень вище; запасний варіант — від підключеного CSS. */
const SITE_ROOT = (() => {
  const script = document.currentScript && document.currentScript.src;
  if (script) return new URL('../', script).href;
  const css = document.querySelector('link[rel="stylesheet"][href*="css/site.min.css"]');
  return css ? new URL('../', css.href).href : new URL('./', window.location.href).href;
})();
const siteUrl = (path) => new URL(path, SITE_ROOT).href;

document.addEventListener('DOMContentLoaded', () => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Плавний скрол до секції + підсвітка ---------- */
  function goTo(id, flashSelector) {
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    const flashEl = flashSelector ? target.querySelector(flashSelector) : null;
    if (flashEl) {
      flashEl.classList.remove('is-flash');
      void flashEl.offsetWidth; // перезапуск анімації
      flashEl.classList.add('is-flash');
      setTimeout(() => flashEl.classList.remove('is-flash'), 1300);
    }
  }

  /* ---------- Хедер: тінь при скролі ---------- */
  const header = document.getElementById('site-header');
  const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Мобільне меню (до 1280 px) ---------- */
  const menuToggle = document.getElementById('menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  const iconOpen = document.getElementById('menu-icon-open');
  const iconClose = document.getElementById('menu-icon-close');

  function setMenu(open) {
    if (!menuToggle || !mobileMenu) return;
    mobileMenu.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
    iconOpen?.classList.toggle('hidden', open);
    iconClose?.classList.toggle('hidden', !open);
  }
  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => setMenu(mobileMenu.hidden));
    mobileMenu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mobileMenu.hidden) { setMenu(false); menuToggle.focus(); }
    });
    // ЛР12: повне меню тепер з 1280 px (xl), а не з 1024 px
    window.matchMedia('(min-width: 1280px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
  }

  /* ---------- Кнопки «Забронювати» в хедері → калькулятор ---------- */
  // На головній — плавний скрол до калькулятора; на інших сторінках — звичайний перехід за посиланням
  document.querySelectorAll('[data-scroll-flash]').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (!document.getElementById(link.dataset.scrollFlash)) return;
      e.preventDefault();
      goTo(link.dataset.scrollFlash, '#step-bike');
    });
  });

  /* ---------- Кнопки бронювання, профіль та 2-крокове модальне вікно <dialog> ---------- */
  const bookingModal = document.getElementById('booking-modal');
  const bookingModalTitle = document.getElementById('booking-modal-title');
  const bookingModalClose = document.getElementById('booking-modal-close');
  const bookingStepForm = document.getElementById('booking-step-form');
  const bookingStepConfirm = document.getElementById('booking-step-confirm');
  const bookingConfirmSummary = document.getElementById('booking-confirm-summary');
  const bookingDoneBtn = document.getElementById('booking-done-btn');
  const bookingNewBtn = document.getElementById('booking-new-btn');
  const bookingForm = document.getElementById('booking-form');
  const bookingPhone = document.getElementById('booking-phone');
  const bookingPhoneError = document.getElementById('booking-phone-error');
  let lastBookingTrigger = null;

  function setBookingPhoneError(message) {
    if (!bookingPhone) return;
    bookingPhone.setCustomValidity(message);
    bookingPhone.classList.toggle('border-danger', Boolean(message));
    if (message) bookingPhone.setAttribute('aria-invalid', 'true');
    else bookingPhone.removeAttribute('aria-invalid');
    if (bookingPhoneError) {
      bookingPhoneError.textContent = message;
      bookingPhoneError.hidden = !message;
    }
  }

  function setBookingStep(step) {
    const isConfirm = step === 'confirm';
    if (bookingStepForm) bookingStepForm.hidden = isConfirm;
    if (bookingStepConfirm) bookingStepConfirm.hidden = !isConfirm;
    if (bookingModalTitle) {
      bookingModalTitle.textContent = isConfirm ? 'Бронювання підтверджено' : 'Оформлення оренди';
    }
  }

  function openBookingModal() {
    if (!bookingModal) return;
    setBookingStep('form');
    setBookingPhoneError('');
    if (typeof bookingModal.showModal !== 'function') {
      bookingModal.setAttribute('open', '');
      bookingPhone?.focus();
      return;
    }
    if (!bookingModal.open) {
      lastBookingTrigger = document.activeElement;
      document.body.classList.add('overflow-hidden');
      bookingModal.showModal();
    }
    requestAnimationFrame(() => bookingPhone?.focus());
  }

  function closeBookingModal() {
    if (!bookingModal) return;
    if (typeof bookingModal.close === 'function' && bookingModal.open) {
      bookingModal.close();
    } else {
      bookingModal.removeAttribute('open');
    }
  }

  bookingModalClose?.addEventListener('click', closeBookingModal);
  bookingDoneBtn?.addEventListener('click', closeBookingModal);
  bookingNewBtn?.addEventListener('click', () => {
    setBookingStep('form');
    setBookingPhoneError('');
    if (bookingPhone) bookingPhone.value = '';
    requestAnimationFrame(() => bookingPhone?.focus());
  });

  bookingModal?.addEventListener('click', (e) => {
    if (e.target !== bookingModal) return;
    const rect = bookingModal.getBoundingClientRect();
    const clickedOutside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (clickedOutside) closeBookingModal();
  });

  bookingModal?.addEventListener('close', () => {
    document.body.classList.remove('overflow-hidden');
    setBookingStep('form');
    setBookingPhoneError('');
    if (lastBookingTrigger && document.contains(lastBookingTrigger)) {
      lastBookingTrigger.focus();
    }
  });

  // Кнопки бронювання з калькулятора спершу перевіряють його дані (хаб, кількість тощо)
  const CALC_BOOKING_LINKS = ['calc-to-booking', 'mobile-to-booking'];

  document.querySelectorAll('a[href="#booking"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const validate = window.BikeDashCalculator?.validateForBooking;
      if (CALC_BOOKING_LINKS.includes(link.id) && typeof validate === 'function' && !validate()) {
        return; // помилки показано в калькуляторі, модальне вікно не відкриваємо
      }
      openBookingModal();
    });
  });

  /* ---------- Профіль → відкриття модального вікна бронювання ---------- */
  document.getElementById('profile-btn')?.addEventListener('click', openBookingModal);

  if (window.location.hash === '#booking') {
    openBookingModal();
  }

  /* ---------- Scroll-spy: активний пункт меню ---------- */
  const spyLinks = document.querySelectorAll('.nav-link[data-spy]');
  const spyIds = [...new Set([...spyLinks].map((l) => l.dataset.spy))];
  function setActive(id) {
    spyLinks.forEach((l) => {
      const on = l.dataset.spy === id;
      l.classList.toggle('is-active', on);
      if (on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
    });
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) setActive(en.target.id); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    spyIds.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    window.addEventListener('scroll', () => { if (window.scrollY < 200) setActive(null); }, { passive: true });
  }

  /* ---------- Картки велосипедів ↔ калькулятор (widget.js) ---------- */
  // Картки створюються динамічно з data.json, тому обробник — делегований на контейнер
  const bikeGrid = document.getElementById('bike-grid');
  const hasCalculator = () => Boolean(document.getElementById('calculator'));

  // Адреса калькулятора на головній з уже обраною моделлю: index.html?bike=<назва>#calculator
  function calculatorUrl(bikeName) {
    const url = new URL('index.html', SITE_ROOT);
    if (bikeName) url.searchParams.set('bike', bikeName);
    url.hash = 'calculator';
    return url.href;
  }

  function selectBike(card, scroll) {
    const radio = [...document.querySelectorAll('#calculator input[name="bike-type"]')]
      .find((r) => r.dataset.name === card.dataset.bike);
    if (radio && !radio.checked) {
      radio.checked = true;
      radio.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (scroll) goTo('calculator', '#step-bike');
  }

  bikeGrid?.addEventListener('click', (e) => {
    const card = e.target.closest('.bike-card');
    if (!card) return;
    if (!hasCalculator()) {
      // Сторінка каталогу: клік на картку чи «Забронювати» веде на калькулятор головної з обраною моделлю;
      // посилання в назві працює саме (його href уже вказує туди ж)
      if (!e.target.closest('a')) window.location.href = calculatorUrl(card.dataset.bike);
      return;
    }
    if (e.target.closest('.bike-card__btn')) {
      selectBike(card, true);
      return;
    }
    if (e.target.closest('a')) e.preventDefault();
    selectBike(card, false);
  });

  // Викликається з widget.js після кожного перерахунку; null — тип не обрано, жодна картка не підсвічена.
  // Останній вибір запам'ятовуємо, щоб підсвітити картку й тоді, коли вона з'явиться пізніше (після fetch)
  let selectedBikeName = null;
  window.syncBikeCards = function (bikeName) {
    selectedBikeName = bikeName || null;
    document.querySelectorAll('#bike-grid .bike-card').forEach((card) => {
      card.classList.toggle('is-selected', Boolean(selectedBikeName) && card.dataset.bike === selectedBikeName);
    });
  };
  // Перехід зі сторінки каталогу: index.html?bike=<назва>#calculator — одразу обираємо модель
  const requestedBike = new URLSearchParams(window.location.search).get('bike');
  if (requestedBike && hasCalculator()) {
    const radio = [...document.querySelectorAll('#calculator input[name="bike-type"]')]
      .find((r) => r.dataset.name === requestedBike);
    if (radio && !radio.checked) {
      radio.checked = true;
      radio.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (radio && window.location.hash === '#calculator') {
      requestAnimationFrame(() => goTo('calculator', '#step-bike'));
    }
  }

  const checkedBike = document.querySelector('#calculator input[name="bike-type"]:checked');
  window.syncBikeCards(checkedBike?.dataset.name || null);

  /* ==========================================================================
     Mock-дані: каталог велосипедів і відгуки завантажуються з data.json
     (асинхронний fetch + async/await) і рендеряться в DOM
     ========================================================================== */
  const DATA_URL = siteUrl('data.json'); // від кореня сайту — працює на будь-якій сторінці
  const FETCH_TIMEOUT_MS = 8000;
  let siteDataPromise = null;

  // Запит із тайм-аутом: якщо сервер «завис», не чекаємо вічно
  async function fetchSiteData() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(DATA_URL, {
        signal: controller.signal,
        headers: { Accept: 'application/json' }
      });
      if (!response.ok) throw new Error(`HTTP ${response.status} під час завантаження ${DATA_URL}`);
      const data = await response.json(); // SyntaxError, якщо JSON зіпсований
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw new TypeError(`${DATA_URL}: очікувався об'єкт { bikes, reviews }`);
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  // Один спільний запит для обох секцій; після невдачі кеш скидається, щоб можна було повторити
  function loadSiteData() {
    if (!siteDataPromise) {
      siteDataPromise = fetchSiteData().catch((error) => {
        siteDataPromise = null;
        throw error;
      });
    }
    return siteDataPromise;
  }

  // Зрозуміле користувачу пояснення; технічні деталі — лише в консоль
  function describeLoadError(error) {
    if (window.location.protocol === 'file:') {
      return 'Браузер не дозволяє завантажити дані зі сторінки, відкритої як файл. Запустіть сайт через локальний сервер (наприклад, Live Server).';
    }
    if (navigator.onLine === false) return 'Немає з’єднання з інтернетом. Перевірте мережу та спробуйте ще раз.';
    if (error && error.name === 'AbortError') return 'Сервер довго не відповідає. Спробуйте ще раз трохи згодом.';
    return null; // залишаємо текст за замовчуванням з HTML
  }

  /* ---------- Безпечне створення DOM (лише textContent, без innerHTML для даних) ---------- */
  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    Object.entries(props).forEach(([key, value]) => {
      if (value === undefined || value === null || value === false) return;
      if (key === 'class') el.className = value;
      else if (key === 'text') el.textContent = value;
      else el.setAttribute(key, value === true ? '' : String(value));
    });
    el.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
    return el;
  }

  // SVG-іконки — сталі розмітки з коду (не з JSON), тому їх можна вставляти як HTML
  const SVG_NS = 'http://www.w3.org/2000/svg';
  function svg(markup) {
    const wrap = document.createElement('div');
    wrap.innerHTML = markup.trim();
    return wrap.firstElementChild;
  }

  const BIKE_ICONS = {
    bolt: '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>',
    city: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M15.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM5 12c-2.8 0-5 2.2-5 5s2.2 5 5 5 5-2.2 5-5-2.2-5-5-5zm0 8.5c-1.9 0-3.5-1.6-3.5-3.5s1.6-3.5 3.5-3.5 3.5 1.6 3.5 3.5-1.6 3.5-3.5 3.5zm5.8-10l2.4-2.4.8.8c1.3 1.3 3 2.1 5.1 2.1V9c-1.5 0-2.7-.6-3.6-1.5l-1.9-1.9c-.5-.4-1-.7-1.6-.7s-1.1.2-1.4.6L8.5 8.4c-.3.4-.5.8-.5 1.3v4.3h2v-3.4l1.5-1.5-1.4 6.8c-.8.3-1.5.9-2 1.6h2.2c.4-.4.9-.8 1.4-1.1L12.5 11l.9 3.5h-2.6v2h4.1l-1.3-6.5-.5-.2.5 1.8-.8-1.1zm7.7 1.5c-2.8 0-5 2.2-5 5s2.2 5 5 5 5-2.2 5-5-2.2-5-5-5zm0 8.5c-1.9 0-3.5-1.6-3.5-3.5s1.6-3.5 3.5-3.5 3.5 1.6 3.5 3.5-1.6 3.5-3.5 3.5z"/></svg>',
    mountain: '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 18l5-8 4 5 5-9 3 12H4z"/></svg>'
  };
  const ARROW_ICON = '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>';
  const STAR_PATH = 'M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.28 3.95a1 1 0 0 0 .95.69h4.15c.97 0 1.37 1.24.59 1.81l-3.36 2.44a1 1 0 0 0-.36 1.12l1.28 3.95c.3.92-.75 1.69-1.54 1.12l-3.36-2.44a1 1 0 0 0-1.18 0l-3.36 2.44c-.79.57-1.84-.2-1.54-1.12l1.28-3.95a1 1 0 0 0-.36-1.12L2.08 9.38c-.78-.57-.38-1.81.6-1.81h4.14a1 1 0 0 0 .95-.69l1.28-3.95Z';

  /* ---------- Перевірка даних: некоректні записи пропускаємо, а не ламаємо всю секцію ---------- */
  const isText = (value) => typeof value === 'string' && value.trim() !== '';

  function isValidBike(bike) {
    return Boolean(bike) && isText(bike.title) && isText(bike.calculatorName)
      && Number.isFinite(bike.pricePerHour) && bike.pricePerHour > 0;
  }

  function isValidReview(review) {
    return Boolean(review) && isText(review.name) && isText(review.text);
  }

  function onlyValid(list, check, label) {
    if (!Array.isArray(list)) {
      console.warn(`[BikeDash] ${DATA_URL}: поле «${label}» має бути масивом`);
      return [];
    }
    const valid = list.filter(check);
    if (valid.length < list.length) {
      console.warn(`[BikeDash] ${DATA_URL}: пропущено некоректних записів у «${label}»: ${list.length - valid.length}`);
    }
    return valid;
  }

  // 1 байк, 3 байки, 14 байків
  function pluralBikes(n) {
    const last = n % 10;
    const lastTwo = n % 100;
    if (last === 1 && lastTwo !== 11) return 'байк';
    if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'байки';
    return 'байків';
  }

  /* ---------- Рендер карток велосипедів ---------- */
  const BIKE_BTN_CLASS = 'bike-card__btn transition-[background-color,box-shadow,color] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171A18] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3FBF3] dark:focus-visible:ring-[#B8F23A] dark:focus-visible:ring-offset-[#0F1210]';

  function bikeStatus(availability) {
    const count = Number.isInteger(availability?.count) && availability.count >= 0 ? availability.count : null;
    if (count === null) return { text: 'Наявність уточнюється', low: false };
    if (count === 0) return { text: 'Немає в наявності', low: true };
    if (availability.low) return { text: `Залишилось ${count} ${pluralBikes(count)}`, low: true };
    return { text: `В наявності (${count} ${pluralBikes(count)})`, low: false };
  }

  function createBikeCard(bike, index) {
    const titleId = `bike-${index + 1}-title`;
    const status = bikeStatus(bike.availability);
    const icon = svg(BIKE_ICONS[bike.icon] || BIKE_ICONS.city);
    const specs = Array.isArray(bike.specs) ? bike.specs.filter((s) => s && isText(s.label)) : [];

    const button = h('button', {
      type: 'button',
      class: BIKE_BTN_CLASS,
      'aria-label': `Забронювати ${bike.title}`
    }, h('span', { class: 'bike-card__btn-label', text: 'Забронювати' }), svg(ARROW_ICON));

    return h('article', {
      class: `bike-card${bike.featured ? ' bike-card--featured' : ''}`,
      'data-bike': bike.calculatorName,
      'aria-labelledby': titleId
    },
      isText(bike.ribbon) ? h('div', { class: 'bike-card__ribbon', text: bike.ribbon }) : null,
      h('div', { class: 'bike-card__top' },
        h('div', { class: 'bike-card__icon', 'aria-hidden': 'true' }, icon),
        h('div', { class: `bike-card__status${status.low ? ' bike-card__status--low' : ''}` },
          h('span', { class: 'bike-card__dot' }), status.text)
      ),
      isText(bike.category) ? h('p', { class: 'bike-card__class', text: bike.category }) : null,
      h('h2', { class: 'bike-card__title', id: titleId }, h('a', { href: hasCalculator() ? '#calculator' : calculatorUrl(bike.calculatorName), text: bike.title })),
      isText(bike.description) ? h('p', { class: 'bike-card__desc', text: bike.description }) : null,
      specs.length ? h('dl', { class: 'bike-card__specs' },
        specs.map((spec) => h('div', {},
          h('dt', { text: spec.label }),
          h('dd', { class: spec.highlight ? 'is-good' : null, text: String(spec.value ?? '—') })
        ))
      ) : null,
      h('div', { class: 'bike-card__footer' },
        h('div', { class: 'bike-card__price' },
          h('span', { class: 'bike-card__price-label', text: 'Тариф оренди' }),
          h('strong', { text: `${bike.pricePerHour} ₴` }),
          h('span', { text: '/ год' })
        ),
        button
      )
    );
  }

  function renderBikes(list) {
    if (!bikeGrid) return;
    const bikes = onlyValid(list, isValidBike, 'bikes');
    if (!bikes.length) {
      bikeGrid.replaceChildren(h('p', { class: 'text', text: 'Каталог тимчасово порожній. Оберіть велосипед у калькуляторі вище.' }));
    } else {
      bikeGrid.replaceChildren(...bikes.map(createBikeCard));
    }
    bikeGrid.removeAttribute('aria-busy');
    window.syncBikeCards(selectedBikeName); // підсвітити вже обрану в калькуляторі модель
  }

  /* ---------- Рендер відгуків ---------- */
  const reviewsList = document.getElementById('reviews-list');
  const reviewsNav = document.querySelectorAll('.reviews-prev, .reviews-next');

  function initials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  }

  function avatarFallback(name) {
    return h('span', {
      class: 'grid w-12 h-12 shrink-0 place-items-center rounded-full bg-emerald-100 font-bold text-emerald-800 ring-2 ring-emerald-100 dark:bg-emerald-900 dark:text-emerald-200 dark:ring-emerald-900',
      'aria-hidden': 'true',
      text: initials(name)
    });
  }

  function createAvatar(review) {
    // CSP дозволяє зображення лише з власного домену та images.unsplash.com
    const src = typeof review.avatar === 'string' && /^https:\/\/images\.unsplash\.com\//.test(review.avatar)
      ? review.avatar : null;
    if (!src) return avatarFallback(review.name);
    const img = h('img', {
      src,
      alt: isText(review.avatarAlt) ? review.avatarAlt : `Фото: ${review.name}`,
      width: 48, height: 48, loading: 'lazy', decoding: 'async',
      class: 'w-12 h-12 rounded-full object-cover ring-2 ring-emerald-100 dark:ring-emerald-900'
    });
    img.addEventListener('error', () => img.replaceWith(avatarFallback(review.name)), { once: true });
    return img;
  }

  function createStars(rating) {
    const value = Math.min(Math.max(Math.round(Number(rating) || 0), 0), 5);
    const wrap = h('div', { class: 'flex gap-0.5 mb-5', role: 'img', 'aria-label': `Рейтинг ${value} з 5 зірок` });
    for (let i = 1; i <= 5; i++) {
      const star = document.createElementNS(SVG_NS, 'svg');
      star.setAttribute('class', `w-5 h-5 ${i <= value ? 'text-amber-400' : 'text-neutral-300 dark:text-neutral-600'}`);
      star.setAttribute('fill', 'currentColor');
      star.setAttribute('viewBox', '0 0 20 20');
      star.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', STAR_PATH);
      star.append(path);
      wrap.append(star);
    }
    return wrap;
  }

  function createReview(review) {
    return h('li', { class: 'swiper-slide h-auto' },
      h('figure', { class: 'h-full flex flex-col rounded-2xl bg-white border border-neutral-200 shadow-sm p-7 m-0 dark:bg-[#181C19] dark:border-[#2C332D]' },
        createStars(review.rating ?? 5),
        h('blockquote', { class: 'text-neutral-700 leading-relaxed grow m-0 dark:text-[#C9D1C9]', text: `«${review.text.trim()}»` }),
        h('figcaption', { class: 'mt-6 flex items-center gap-4' },
          createAvatar(review),
          h('div', {},
            h('p', { class: 'font-semibold text-neutral-900 m-0 dark:text-[#E8EFE8]', text: review.name }),
            isText(review.role) ? h('p', { class: 'text-sm text-neutral-500 m-0 dark:text-[#8E978E]', text: review.role }) : null
          )
        )
      )
    );
  }

  // Swiper ініціалізуємо лише тоді, коли є і бібліотека, і відрендерені слайди
  let reviewsRendered = false;
  let swiperLoaded = false;
  const setReviewsNavVisible = (visible) => reviewsNav.forEach((btn) => { btn.style.visibility = visible ? '' : 'hidden'; });
  setReviewsNavVisible(false);

  function renderReviews(list) {
    if (!reviewsList) return;
    const reviews = onlyValid(list, isValidReview, 'reviews');
    if (!reviews.length) {
      reviewsList.replaceChildren(h('li', { class: 'text-center text-neutral-600 dark:text-[#A3ACA3]', text: 'Відгуків поки немає.' }));
      reviewsList.removeAttribute('aria-busy');
      return;
    }
    reviewsList.replaceChildren(...reviews.map(createReview));
    reviewsList.removeAttribute('aria-busy');
    reviewsRendered = true;
    tryInitReviews();
  }

  /* ---------- Стан «помилка» для секції ---------- */
  function setSectionError(container, errorBox, error) {
    if (!errorBox) return;
    const textEl = errorBox.querySelector('[data-error-text]');
    if (textEl) {
      textEl.dataset.defaultText ??= textEl.textContent;
      textEl.textContent = (error && describeLoadError(error)) || textEl.dataset.defaultText;
    }
    errorBox.hidden = !error;
    if (container) container.hidden = Boolean(error);
  }

  const bikeGridError = document.getElementById('bike-grid-error');
  const reviewsError = document.getElementById('reviews-error');

  async function renderSiteData() {
    setSectionError(bikeGrid, bikeGridError, null);
    setSectionError(reviewsList, reviewsError, null);
    bikeGrid?.setAttribute('aria-busy', 'true');
    reviewsList?.setAttribute('aria-busy', 'true');

    let data;
    try {
      data = await loadSiteData();
    } catch (error) {
      console.error(`[BikeDash] Не вдалося завантажити ${DATA_URL}:`, error);
      setSectionError(bikeGrid, bikeGridError, error);
      setSectionError(reviewsList, reviewsError, error);
      return;
    }

    // Кожна секція окремо: збій рендеру однієї не ламає іншу
    try {
      renderBikes(data.bikes);
    } catch (error) {
      console.error('[BikeDash] Помилка рендеру каталогу:', error);
      setSectionError(bikeGrid, bikeGridError, error);
    }
    try {
      renderReviews(data.reviews);
    } catch (error) {
      console.error('[BikeDash] Помилка рендеру відгуків:', error);
      setSectionError(reviewsList, reviewsError, error);
    }
  }

  [bikeGridError, reviewsError].forEach((box) => {
    box?.querySelector('[data-retry]')?.addEventListener('click', () => renderSiteData());
  });

  // data.json потрібен лише сторінкам з каталогом (bikes/) або відгуками (головна)
  if (bikeGrid || reviewsList) renderSiteData();

  /* ---------- Телефон: незмінний префікс +380, маска +380 (XX) XXX-XX-XX та валідація ---------- */
  function pluralDigits(n) {
    if (n === 1) return 'цифру';
    if (n >= 2 && n <= 4) return 'цифри';
    return 'цифр';
  }

  function validateUkrainianPhone(input) {
    if (!input) return 'Введіть 9 цифр номера після +380.';
    const digits = input.value.replace(/\D/g, '');
    if (/^380\d{9}$/.test(digits)) return '';
    const entered = digits.startsWith('380') ? digits.slice(3).length : 0;
    const missing = Math.max(1, 9 - entered);
    return entered === 0
      ? 'Введіть 9 цифр номера після +380.'
      : `Введіть ще ${missing} ${pluralDigits(missing)} номера після +380.`;
  }

  function setupUkrainianPhoneMask(input, onEdit) {
    if (!input) return;
    const PREFIX = '+380 ';
    const PREFIX_LEN = PREFIX.length;

    function extractLocalDigits(raw) {
      const str = String(raw || '');
      let digits;

      if (str.startsWith('+380')) {
        const afterPrefix = str.slice(4);
        digits = afterPrefix.replace(/\D/g, '');
        if (digits.startsWith('380') && (afterPrefix.includes('+') || digits.length > 9)) {
          digits = digits.slice(3);
        }
      } else if (/^\+3?8?$/.test(str)) {
        return '';
      } else if (str.startsWith('+38')) {
        digits = str.slice(3).replace(/\D/g, '');
      } else {
        digits = str.replace(/\D/g, '');
        if (digits.startsWith('380')) digits = digits.slice(3);
        else if (digits.startsWith('80') && digits.length >= 11) digits = digits.slice(2);
      }

      if (digits.startsWith('0')) digits = digits.slice(1);
      return digits.slice(0, 9);
    }

    function formatDigits(d) {
      if (!d.length) return PREFIX;
      if (d.length <= 2) return `${PREFIX}(${d}`;
      if (d.length <= 5) return `${PREFIX}(${d.slice(0, 2)}) ${d.slice(2)}`;
      if (d.length <= 7) return `${PREFIX}(${d.slice(0, 2)}) ${d.slice(2, 5)}-${d.slice(5)}`;
      return `${PREFIX}(${d.slice(0, 2)}) ${d.slice(2, 5)}-${d.slice(5, 7)}-${d.slice(7, 9)}`;
    }

    function caretIndexForDigitCount(formatted, count) {
      if (count <= 0) return PREFIX_LEN;
      let seen = 0;
      for (let i = PREFIX_LEN; i < formatted.length; i++) {
        if (/\d/.test(formatted[i])) {
          seen++;
          if (seen === count) return i + 1;
        }
      }
      return formatted.length;
    }

    function applyFormat(targetDigitCount = null, notify = true) {
      const raw = input.value;
      const sel = input.selectionStart ?? raw.length;
      const atEnd = sel === raw.length;

      let digitsBefore = 0;
      if (targetDigitCount !== null) {
        digitsBefore = targetDigitCount;
      } else if (!atEnd && raw.startsWith('+380')) {
        digitsBefore = raw.slice(4, Math.max(4, sel)).replace(/\D/g, '').length;
      }

      const digits = extractLocalDigits(raw);
      const formatted = formatDigits(digits);
      input.value = formatted;

      const nextPos = (targetDigitCount === null && atEnd)
        ? formatted.length
        : caretIndexForDigitCount(formatted, Math.min(digitsBefore, digits.length));

      input.setSelectionRange(nextPos, nextPos);
      if (notify && onEdit) onEdit();
    }

    function keepCaretAfterPrefix() {
      const start = input.selectionStart ?? 0;
      const end = input.selectionEnd ?? 0;
      if (start === end && start < PREFIX_LEN) {
        input.setSelectionRange(PREFIX_LEN, PREFIX_LEN);
      }
    }

    input.addEventListener('focus', () => {
      if (!input.value.startsWith('+380')) {
        applyFormat(0, false);
      }
      requestAnimationFrame(keepCaretAfterPrefix);
    });

    input.addEventListener('mouseup', () => requestAnimationFrame(keepCaretAfterPrefix));

    input.addEventListener('keydown', (e) => {
      const start = input.selectionStart ?? 0;
      const end = input.selectionEnd ?? 0;

      if (e.key === 'Home' && !e.shiftKey) {
        e.preventDefault();
        input.setSelectionRange(PREFIX_LEN, PREFIX_LEN);
        return;
      }

      if (e.key === 'ArrowLeft' && !e.shiftKey && start === end && start <= PREFIX_LEN) {
        e.preventDefault();
        return;
      }

      if (e.key === 'Backspace') {
        if (start === end) {
          if (start <= PREFIX_LEN) {
            e.preventDefault();
            input.setSelectionRange(PREFIX_LEN, PREFIX_LEN);
            return;
          }
          // Якщо перед курсором розділювач маски — видаляємо цифру перед ним
          if (/\D/.test(input.value[start - 1])) {
            e.preventDefault();
            const val = input.value;
            const digitsLeft = val.slice(PREFIX_LEN, start).replace(/\D/g, '');
            const digitsRight = val.slice(start).replace(/\D/g, '');
            if (digitsLeft.length > 0) {
              input.value = PREFIX + digitsLeft.slice(0, -1) + digitsRight;
              applyFormat(digitsLeft.length - 1);
            } else {
              input.setSelectionRange(PREFIX_LEN, PREFIX_LEN);
            }
          }
        } else if (start < PREFIX_LEN) {
          e.preventDefault();
          const digitsAfterSel = input.value.slice(Math.max(end, PREFIX_LEN)).replace(/\D/g, '');
          input.value = PREFIX + digitsAfterSel;
          applyFormat(0);
        }
      } else if (e.key === 'Delete') {
        if (start === end && start < PREFIX_LEN) {
          e.preventDefault();
          input.setSelectionRange(PREFIX_LEN, PREFIX_LEN);
        } else if (start !== end && start < PREFIX_LEN) {
          e.preventDefault();
          const digitsAfterSel = input.value.slice(Math.max(end, PREFIX_LEN)).replace(/\D/g, '');
          input.value = PREFIX + digitsAfterSel;
          applyFormat(0);
        }
      }
    });

    input.addEventListener('input', () => applyFormat(null, true));
    input.addEventListener('cut', () => setTimeout(() => applyFormat(null, true), 0));
  }

  /* ---------- Форма бронювання (крок 1 -> крок 2 у модалці) ---------- */
  setupUkrainianPhoneMask(bookingPhone, () => setBookingPhoneError(''));

  bookingForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!bookingPhone) return;

    if (!bookingPhone.value.startsWith('+380')) {
      bookingPhone.value = '+380 ';
    }

    const errorMsg = validateUkrainianPhone(bookingPhone);
    if (errorMsg) {
      setBookingPhoneError(errorMsg);
      bookingPhone.reportValidity();
      bookingPhone.focus();
      bookingPhone.setSelectionRange(bookingPhone.value.length, bookingPhone.value.length);
      return;
    }

    const pin = document.getElementById('booking-pin');
    if (pin) pin.textContent = String(Math.floor(1000 + Math.random() * 9000));

    if (bookingConfirmSummary) {
      const bike = document.getElementById('booking-bike')?.textContent.trim() || '';
      const duration = document.getElementById('booking-duration')?.textContent.trim() || '';
      const total = document.getElementById('booking-total-price')?.textContent.trim() || '';
      bookingConfirmSummary.textContent = `${bike} · ${duration} · ${total} · ${bookingPhone.value}`;
    }

    // Очищаємо лише телефон, щоб не скинути значення байка/тривалості/суми з калькулятора
    bookingPhone.value = '';
    setBookingPhoneError('');
    setBookingStep('confirm');
    document.getElementById('confirmation-title')?.focus({ preventScroll: true });
  });

  /* ---------- SOS-форма: без перезавантаження, з повідомленням про статус ---------- */
  const sosForm = document.getElementById('sos-form');
  const sosPhone = document.getElementById('sos-phone');
  const sosStatus = document.getElementById('sos-status');

  function setSosError(message) {
    if (!sosPhone) return;
    sosPhone.setCustomValidity(message);
    sosPhone.classList.toggle('border-danger', Boolean(message));
    if (message) sosPhone.setAttribute('aria-invalid', 'true');
    else sosPhone.removeAttribute('aria-invalid');
    if (sosStatus && message) {
      sosStatus.className = 'text-s text-danger font-medium';
      sosStatus.textContent = message;
    }
  }

  sosForm?.setAttribute('novalidate', '');

  setupUkrainianPhoneMask(sosPhone, () => {
    setSosError('');
    if (sosStatus) {
      sosStatus.className = 'text-s';
      sosStatus.textContent = '';
    }
  });

  sosForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!sosPhone) return;

    if (!sosPhone.value.startsWith('+380')) {
      sosPhone.value = '+380 ';
    }

    const msg = validateUkrainianPhone(sosPhone);
    if (msg) {
      setSosError(msg);
      sosPhone.reportValidity();
      sosPhone.focus();
      sosPhone.setSelectionRange(sosPhone.value.length, sosPhone.value.length);
      return;
    }

    const sentNumber = sosPhone.value;
    setSosError('');
    if (sosStatus) {
      sosStatus.className = 'text-s text-success font-medium';
      sosStatus.textContent = `Запит прийнято. Ми зателефонуємо на ${sentNumber}.`;
    }
    sosForm.reset();
  });

  /* ---------- Станції прокату: вибір і синхронізація з мапою та модальним вікном ---------- */
  const stationButtons = [...document.querySelectorAll('#station-list .station-pill')];
  const stationTitleEl = document.getElementById('selected-station-title');
  const stationAddressEl = document.getElementById('selected-station-address');
  const stationBikesEl = document.getElementById('selected-station-bikes');
  const bookingStationEl = document.getElementById('booking-station');

  /* Фасад мапи Google: замість iframe спершу кнопка-заглушка (без стороннього JS і cookie на старті).
     Повертає створений iframe. focus — лише коли користувач натиснув саму заглушку. */
  function loadMapFacade(facade, { focus = false } = {}) {
    const iframe = document.createElement('iframe');
    iframe.src = facade.dataset.mapSrc;
    iframe.title = facade.dataset.mapTitle || 'Мапа';
    if (facade.dataset.mapId) iframe.id = facade.dataset.mapId;
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    iframe.allowFullscreen = true;
    facade.replaceWith(iframe);
    if (focus) iframe.focus();
    return iframe;
  }

  document.querySelectorAll('.map-facade[data-map-src]').forEach((facade) => {
    facade.addEventListener('click', () => loadMapFacade(facade, { focus: true }), { once: true });
  });

  function selectStation(btn) {
    if (!btn) return;
    stationButtons.forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });

    const { stationName, stationAddress, stationBikes, stationMap } = btn.dataset;
    if (stationTitleEl && stationName) stationTitleEl.textContent = stationName;
    if (stationAddressEl && stationAddress) stationAddressEl.textContent = stationAddress;
    if (stationBikesEl && stationBikes) stationBikesEl.textContent = stationBikes;
    if (bookingStationEl && stationName) bookingStationEl.textContent = stationName;
    if (stationMap) {
      const mapTitle = stationName ? `Інтерактивна мапа станції ${stationName} у Львові` : null;
      const facade = document.getElementById('stations-map-facade');
      if (facade) {
        // Мапа ще не завантажена: користувач обрав станцію — показуємо мапу саме цієї станції
        facade.dataset.mapSrc = stationMap;
        if (mapTitle) facade.dataset.mapTitle = mapTitle;
        loadMapFacade(facade);
      } else {
        const mapIframe = document.getElementById('stations-map-iframe');
        if (mapIframe && mapIframe.src !== stationMap) {
          mapIframe.src = stationMap;
          if (mapTitle) mapIframe.title = mapTitle;
        }
      }
    }
  }

  stationButtons.forEach((btn) => {
    btn.addEventListener('click', () => selectStation(btn));
  });

  /* ---------- Відео YouTube: фасад, плеєр лише після кліку ---------- */
  document.querySelectorAll('.video-facade[data-video-src]').forEach((facade) => {
    facade.addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      iframe.src = facade.dataset.videoSrc;
      iframe.title = facade.dataset.videoTitle || 'Відео';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allowFullscreen = true;
      facade.replaceWith(iframe);
      iframe.focus();
    }, { once: true });
  });

  /* ---------- Typed.js: перша фраза вже в HTML; рух вимикається за reduced motion ---------- */
  const typedEl = document.getElementById('typed-text');
  if (typedEl && typeof Typed !== 'undefined' && !reduceMotion) {
    const typed = new Typed(typedEl, {
      // перша фраза («без черг та дзвінків.») уже показана статично — Typed стирає її й продовжує
      strings: ['за 90 секунд.', 'без застави.', 'без черг та дзвінків.'],
      typeSpeed: 50,
      backSpeed: 30,
      startDelay: 2500,
      loop: true
    });
    // Пауза, коли hero поза екраном (не навантажуємо основний потік даремно)
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) typed.start(); else typed.stop();
      }).observe(typedEl);
    }
  }

  /* ---------- Завантаження бібліотеки на вимогу (CSS + JS) ---------- */
  function loadLibrary({ css, js }) {
    return new Promise((resolve, reject) => {
      let pending = 2;
      const done = () => { if (--pending === 0) resolve(); };
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = css;
      link.onload = done;
      link.onerror = reject;
      const script = document.createElement('script');
      script.src = js;
      script.onload = done;
      script.onerror = reject;
      document.head.append(link, script);
    });
  }

  /* ---------- Swiper: слайдер відгуків (завантажується, коли секція наближається до екрана) ---------- */
  const reviewsEl = document.querySelector('.reviews-swiper');

  // Викликається і після завантаження Swiper, і після рендеру відгуків з data.json — стартує, коли готові обидва
  function tryInitReviews() {
    if (reviewsRendered && swiperLoaded) initReviews();
  }

  function initReviews() {
    if (!reviewsEl || typeof Swiper === 'undefined' || reviewsEl.swiper) return;
    setReviewsNavVisible(true);
    const reviews = new Swiper(reviewsEl, {
      slidesPerView: 1,
      spaceBetween: 24,
      loop: true,
      grabCursor: true,
      autoplay: reduceMotion ? false : { delay: 3500, disableOnInteraction: false, pauseOnMouseEnter: true },
      a11y: {
        slideRole: 'listitem', // зберігає семантику <ul>/<li> (замість role="group")
        prevSlideMessage: 'Попередній відгук',
        nextSlideMessage: 'Наступний відгук',
        firstSlideMessage: 'Це перший відгук',
        lastSlideMessage: 'Це останній відгук',
        paginationBulletMessage: 'Перейти до відгуку {{index}}',
        slideLabelMessage: 'Відгук {{index}} з {{slidesLength}}'
      },
      pagination: { el: '.swiper-pagination', clickable: true },
      navigation: { nextEl: '.reviews-next', prevEl: '.reviews-prev' },
      breakpoints: {
        640: { slidesPerView: 2, spaceBetween: 24 },
        1024: { slidesPerView: 3, spaceBetween: 32 }
      }
    });

    if (reviews.autoplay && !reduceMotion) {
      // Пауза, коли фокус клавіатури всередині слайдера (WCAG 2.2.2)
      let focusInside = false;
      reviewsEl.addEventListener('focusin', () => { focusInside = true; reviews.autoplay.stop(); });
      reviewsEl.addEventListener('focusout', (e) => {
        if (reviewsEl.contains(e.relatedTarget)) return;
        focusInside = false;
        reviews.autoplay.start();
      });
      // Пауза, коли слайдер поза екраном
      new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && !focusInside) reviews.autoplay.start(); else reviews.autoplay.stop();
      }).observe(reviewsEl);
    }
  }

  if (reviewsEl) {
    const loadReviews = () => loadLibrary({
      css: siteUrl('vendor/swiper/swiper-bundle.min.css'),
      js: siteUrl('vendor/swiper/swiper-bundle.min.js')
    }).then(() => {
      swiperLoaded = true;
      tryInitReviews();
    }).catch(() => { /* без слайдера відгуки лишаються звичайним списком */ });

    if ('IntersectionObserver' in window) {
      const nearReviews = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        nearReviews.disconnect();
        loadReviews();
      }, { rootMargin: '600px 0px' });
      nearReviews.observe(reviewsEl);
    } else {
      loadReviews();
    }
  }

  /* ---------- Fancybox: завантаження лише під час взаємодії з галереєю ---------- */
  const galleryLinks = document.querySelectorAll('[data-fancybox="bike-gallery"]');
  let fancyboxReady = null;

  function loadFancybox() {
    if (fancyboxReady) return fancyboxReady;
    fancyboxReady = loadLibrary({
      css: siteUrl('vendor/fancybox/fancybox.css'),
      js: siteUrl('vendor/fancybox/fancybox.umd.js')
    }).then(() => {
      Fancybox.bind('[data-fancybox="bike-gallery"]', {
        showClass: 'f-fadeIn',
        hideClass: 'f-fadeOut',
        Carousel: { transition: 'fade' },
        Images: { zoom: true, Panzoom: { maxScale: 4 } },
        Toolbar: { display: { left: [], middle: ['prev', 'infobar'], right: ['zoomIn', 'zoomOut', 'close'] } }
      });
    });
    return fancyboxReady;
  }

  galleryLinks.forEach((link) => {
    ['pointerenter', 'focus', 'touchstart'].forEach((type) =>
      link.addEventListener(type, () => { loadFancybox().catch(() => {}); }, { once: true, passive: true }));
    // Якщо клік стався раніше, ніж бібліотека встигла завантажитись, — відкриваємо після завантаження
    link.addEventListener('click', (e) => {
      if (typeof Fancybox !== 'undefined') return; // далі працює Fancybox.bind
      e.preventDefault();
      loadFancybox().then(() => link.click()).catch(() => { window.location.href = link.href; });
    });
  });
});
