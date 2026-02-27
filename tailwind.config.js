/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './App.{js,jsx}',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        dark: '#0a0a0a',
        card: '#1a1a1a',
        accent: '#6C5CE7',
        'accent-light': '#A29BFE',
        success: '#00D2D3',
        warning: '#FECA57',
      },
    },
  },
  plugins: [],
};
