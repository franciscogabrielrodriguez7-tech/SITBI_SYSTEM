/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sena: {
          DEFAULT: '#39A900',
          oscuro: '#2E8600',
        },
        'sena-azul': '#00324D',
        fondo: '#F8FAFC',
      },
    },
  },
  plugins: [],
};
