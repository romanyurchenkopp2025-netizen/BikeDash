// Усі HTML-сторінки сайту — єдиний список для скриптів збірки й тестів.
// Додаєте сторінку — допишіть її сюди, у tailwind.config.js (content) і в sitemap.xml.
export const PAGES = [
  'index.html',              // Головна: hero, калькулятор, відгуки
  'bikes/index.html',        // Велосипеди й тарифи: каталог із data.json, галерея
  'how-it-works/index.html', // Інструкція: кроки оренди, відео
  'stations/index.html',     // Станції: список хабів, мапа
  'help/index.html',         // Допомога: FAQ, SOS-форма
  'feedback-form/index.html' // Зв'язатися з нами: форма зворотного зв'язку
];
