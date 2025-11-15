/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        'primary': '#10a5e8',
        'secondary': '#374151',
        'accent': '#f59e0b',
        'bg-light': '#f9fafb',
      }
    }
  },
  plugins: [],
}
