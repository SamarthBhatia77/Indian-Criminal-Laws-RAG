/** @type {import('tailwindcss').Config} */
// Tailwind only supplies the base reset. The design lives in src/index.css.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {} },
  plugins: [],
};
