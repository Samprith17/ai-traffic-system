/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'dashboard-bg': '#0d121f',
        'sidebar-bg': '#151c2c',
        'accent-blue': '#38bdf8',
      }
    },
  },
  plugins: [],
}
