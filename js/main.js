/* ==========================================================================
   BikeDash — взаємодії лендингу (ЛР12)
   Раніше цей код був у вбудованих <script> в index.html і в
   feedback-form/assets/js/success-modal.js. Винесено в окремий файл, щоб:
   - підключати його з defer (не блокує розбір сторінки);
   - мати змогу ввімкнути суворий Content-Security-Policy (без 'unsafe-inline').
   ========================================================================== */
'use strict';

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
  document.querySelectorAll('[data-scroll-flash]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      goTo(link.dataset.scrollFlash, '#step-bike');
    });
  });

  /* ---------- Калькулятор → форма бронювання ---------- */
  ['calc-to-booking', 'mobile-to-booking'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', (e) => {
      e.preventDefault();
      goTo('booking', 'form.card');
    });
  });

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

  /* ---------- Профіль → форма бронювання ---------- */
  document.getElementById('profile-btn')?.addEventListener('click', () => {
    goTo('booking', 'form.card');
    setTimeout(() => document.getElementById('booking-phone')?.focus({ preventScroll: true }), 500);
  });

  /* ---------- Картки велосипедів ↔ калькулятор (widget.js) ---------- */
  const bikeCards = document.querySelectorAll('.bike-card');

  function selectBike(card, scroll) {
    const radio = [...document.querySelectorAll('#calculator input[name="bike-type"]')]
      .find((r) => r.dataset.name === card.dataset.bike);
    if (radio && !radio.checked) {
      radio.checked = true;
      radio.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (scroll) goTo('calculator', '#step-bike');
  }

  bikeCards.forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.bike-card__btn')) return;
      if (e.target.closest('a')) e.preventDefault();
      selectBike(card, false);
    });
    card.querySelector('.bike-card__btn')?.addEventListener('click', () => selectBike(card, true));
  });

  // Викликається з widget.js після кожного перерахунку
  window.syncBikeCards = function (bikeName) {
    bikeCards.forEach((card) => card.classList.toggle('is-selected', card.dataset.bike === bikeName));
  };
  const checkedBike = document.querySelector('#calculator input[name="bike-type"]:checked');
  window.syncBikeCards(checkedBike?.dataset.name || 'E-Bike Turbo');

  /* ---------- Телефон: проста перевірка формату (+380XXXXXXXXX або 0XXXXXXXXX) ---------- */
  function isValidPhone(value) {
    const digits = value.replace(/\D/g, '');
    return /^380\d{9}$/.test(digits) || /^0\d{9}$/.test(digits);
  }
  function checkPhone(input) {
    if (!input) return false;
    input.setCustomValidity('');
    if (input.value.trim() && !isValidPhone(input.value)) {
      input.setCustomValidity('Введіть номер у форматі +380 XX XXX XX XX.');
    }
    return input.reportValidity();
  }

  /* ---------- Форма бронювання: без перезавантаження сторінки ---------- */
  const bookingForm = document.getElementById('booking-form');
  const bookingPhone = document.getElementById('booking-phone');
  bookingPhone?.addEventListener('input', () => bookingPhone.setCustomValidity(''));
  bookingForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!checkPhone(bookingPhone)) return;
    const pin = document.getElementById('booking-pin');
    if (pin) pin.textContent = String(Math.floor(1000 + Math.random() * 9000));
    const confirmTitle = document.getElementById('confirmation-title');
    goTo('booking', '.card-confirm');
    confirmTitle?.focus({ preventScroll: true });
  });

  /* ---------- SOS-форма: без перезавантаження, з повідомленням про статус ---------- */
  const sosForm = document.getElementById('sos-form');
  const sosPhone = document.getElementById('sos-phone');
  const sosStatus = document.getElementById('sos-status');
  sosPhone?.addEventListener('input', () => sosPhone.setCustomValidity(''));
  sosForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!checkPhone(sosPhone)) return;
    if (sosStatus) sosStatus.textContent = 'Запит прийнято. Ми зателефонуємо на вказаний номер.';
    sosForm.reset();
  });

  /* ---------- Міні-мапа в hero: фасад, iframe лише після кліку ---------- */
  document.querySelectorAll('.map-facade[data-map-src]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      iframe.src = btn.dataset.mapSrc;
      iframe.title = btn.dataset.mapTitle || 'Мапа';
      iframe.referrerPolicy = 'no-referrer-when-downgrade';
      btn.replaceWith(iframe);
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

  function initReviews() {
    if (!reviewsEl || typeof Swiper === 'undefined' || reviewsEl.swiper) return;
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
      css: 'vendor/swiper/swiper-bundle.min.css',
      js: 'vendor/swiper/swiper-bundle.min.js'
    }).then(initReviews).catch(() => { /* без слайдера відгуки лишаються звичайним списком */ });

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
      css: 'vendor/fancybox/fancybox.css',
      js: 'vendor/fancybox/fancybox.umd.js'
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
