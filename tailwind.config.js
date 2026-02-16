/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        production: '#3B82F6',
        maintenance: '#F97316',
        break: '#10B981',
        education: '#A855F7',
      },
    },
  },
  plugins: [],
}
