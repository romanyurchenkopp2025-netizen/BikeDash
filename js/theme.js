/* ==========================================================================
   BikeDash — світла / темна тема

   • Підключається в <head> БЕЗ defer: клас .dark ставиться ще до першого
     малювання сторінки, тому немає «спалаху» світлої теми.
   • Перший візит: тема як у системі (prefers-color-scheme).
   • Після кліку на перемикач вибір зберігається в localStorage і має пріоритет.
   • Перемикачі — будь-які кнопки з атрибутом data-theme-toggle (role="switch").
   • Використовується на головній і на сторінці feedback-form.
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'bikedash-theme';
  const root = document.documentElement;
  const media = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

  // localStorage може бути недоступний (приватний режим, заборона cookie) — тоді просто не зберігаємо
  function readStored() {
    try {
      const value = window.localStorage.getItem(STORAGE_KEY);
      return value === 'dark' || value === 'light' ? value : null; // сміттєві значення ігноруємо
    } catch (_) {
      return null;
    }
  }

  function store(theme) {
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch (_) { /* не вдалося зберегти — тема діє до закриття сторінки */ }
  }

  const systemTheme = () => (media && media.matches ? 'dark' : 'light');
  const currentTheme = () => readStored() || systemTheme();

  function syncToggles(theme) {
    const isDark = theme === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-checked', String(isDark));
      btn.title = isDark ? 'Увімкнути світлу тему' : 'Увімкнути темну тему';
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#0F1210' : '#F3FBF3');
  }

  function applyTheme(theme) {
    root.classList.toggle('dark', theme === 'dark');
    // Нативні елементи (чекбокси, скролбар, select) — у кольорах обраної теми, а не системної
    root.style.colorScheme = theme;
    syncToggles(theme);
  }

  // 1. Одразу, до відображення <body>
  applyTheme(currentTheme());

  // 2. Користувач ще нічого не обрав — стежимо за зміною системної теми
  const onSystemChange = () => { if (!readStored()) applyTheme(systemTheme()); };
  if (media) {
    if (typeof media.addEventListener === 'function') media.addEventListener('change', onSystemChange);
    else if (typeof media.addListener === 'function') media.addListener(onSystemChange); // старі Safari
  }

  // 3. Тему змінили в іншій вкладці — синхронізуємо
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) applyTheme(currentTheme());
  });

  // 4. Перемикачі
  document.addEventListener('DOMContentLoaded', () => {
    syncToggles(currentTheme());

    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = root.classList.contains('dark') ? 'light' : 'dark';
        root.classList.add('theme-switching');      // коротка плавна зміна кольорів
        applyTheme(next);
        store(next);
        window.setTimeout(() => root.classList.remove('theme-switching'), 300);
      });
    });
  });
})();
