/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './App.{js,jsx}',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        dark: '#0d0010',
        card: '#1a0f24',
        accent: '#c9a96e',
        'accent-light': '#e0c992',
        success: '#4ade80',
        warning: '#fbbf24',
      },
    },
  },
  plugins: [],
};
