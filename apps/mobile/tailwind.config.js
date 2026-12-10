/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          purple: '#4C1D95',
          navy: '#0F172A',
          green: '#10B981',
        },
      },
    },
  },
  plugins: [],
};
