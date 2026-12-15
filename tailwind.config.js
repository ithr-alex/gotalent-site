/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./index.html', './privacy.html', './script.js'],
  theme: {
    extend: {
      colors: {
        gold: {
          DEFAULT: '#f5c518',
          hover: '#e0b20f',
          glow: 'rgba(245, 197, 24, 0.45)',
          subtle: 'rgba(245, 197, 24, 0.15)',
        },
        dark: {
          900: '#080808',
          800: '#111111',
          700: '#171717',
          600: '#242424',
          500: '#333333',
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
