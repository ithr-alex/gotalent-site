/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './privacy.html', './script.js'],
  theme: {
    extend: {
      colors: {
        gold: {
          DEFAULT: '#f5c518',
          hover: '#e0b20f',
        },
        dark: {
          900: '#080808',
          800: '#111111',
          700: '#171717',
          600: '#242424',
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
