/* Vercel Web Analytics — підключення лише на розгорнутому сайті.
   Скрипт /_vercel/insights/script.js віддає сам Vercel; на localhost / Live Server його немає,
   і безумовне підключення давало 404 + помилку MIME у консолі (Lighthouse → Best Practices).
   Окремий файл, а не вбудований <script>: CSP дозволяє лише script-src 'self'. */
(function () {
  'use strict';

  var host = location.hostname;
  var isLocal =
    location.protocol === 'file:' ||
    host === '' ||
    host === 'localhost' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    /^(127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host);

  if (isLocal || location.protocol !== 'https:') return;

  // Черга подій до завантаження скрипта (так рекомендує документація Vercel)
  window.va = window.va || function () {
    (window.vaq = window.vaq || []).push(arguments);
  };

  var script = document.createElement('script');
  script.src = '/_vercel/insights/script.js';
  script.defer = true;
  document.head.appendChild(script);
})();
