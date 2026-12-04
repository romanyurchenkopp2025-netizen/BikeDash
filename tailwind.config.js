/** Tailwind CSS 3 — конфігурація BikeDash (ЛР12).
 *  Раніше ці налаштування були у вбудованому <script> разом із cdn.tailwindcss.com.
 *  Збірка: npm run build (див. package.json). */
module.exports = {
  // Темна тема вмикається класом .dark на <html> (ставить js/theme.js), а не лише системним налаштуванням
  darkMode: 'class',
  content: ['./index.html', './bikes/index.html', './how-it-works/index.html', './stations/index.html', './help/index.html', './js/main.js', './js/widget.js', './js/theme.js'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#171A18', hover: '#262B28' },
        accent:  { DEFAULT: '#B8F23A', hover: '#A5DC2F' },
        canvas: '#F3FBF3',
        surface: { card: '#FFFFFF', alt: '#EAF3EA', inverse: '#202421' },
        ink: { DEFAULT: '#171A18', secondary: '#5F665F', inverse: '#F3FBF3', 'inverse-soft': '#E2E8E2', 'inverse-muted': '#A3ACA3' },
        line: { subtle: '#D7E0D7', control: '#858E85', inverse: '#2A302B' },
        success: '#1E7E34',
        warning: '#9C5400',
        danger:  '#BA1A1A'
      },
      fontFamily: { heading: ['"Plus Jakarta Sans"', 'sans-serif'] },
      boxShadow: {
        card: '0 12px 32px rgba(23, 26, 24, 0.08)',
        glow: '0 4px 18px rgba(184, 242, 58, 0.40)'
      },
      maxWidth: { container: '1140px' }
    }
  }
};
