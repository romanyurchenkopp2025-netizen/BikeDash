/** Tailwind CSS 3 — сторінка форми зворотного зв'язку (feedback-form/).
 *  Замінює cdn.tailwindcss.com: CSS збирається заздалегідь (npm run build:css → scripts/build-css.mjs).
 *  Окремий конфіг, щоб класи форми не роздували CSS головної сторінки і навпаки.
 *  Тема та сама, що в CDN за замовчуванням: лише darkMode: 'class' (як було в inline-конфігу). */
module.exports = {
  darkMode: 'class',
  content: [
    './feedback-form/index.html',
    './feedback-form/assets/js/*.js',
    './js/theme.js'
  ]
};
