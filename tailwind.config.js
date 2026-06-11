/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#06111f',
          900: '#0a172a',
          850: '#0f2138',
          800: '#102540',
          700: '#173a61'
        },
        nexa: {
          teal: '#19d3c5',
          mint: '#8bf5e9',
          gold: '#f8d66d',
          rose: '#fb7185',
          blue: '#60a5fa'
        }
      },
      boxShadow: {
        panel: '0 20px 60px rgba(0,0,0,0.24)'
      }
    }
  },
  plugins: []
};
