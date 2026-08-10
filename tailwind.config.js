/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        base: {
          50: '#f4f8f7',
          100: '#dfe9e7',
          200: '#b9cdc9',
          300: '#8babA6',
          400: '#5c8a83',
          500: '#3d6b64',
          600: '#2c534f',
          700: '#233f3d',
          800: '#1a2e2d',
          900: '#101818',
          950: '#0a0f0f'
        },
        accent: {
          400: '#6ee7b7',
          500: '#34d399',
          600: '#10b981',
          700: '#059669'
        },
        energy: {
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c'
        }
      },
      fontFamily: {
        display: ['system-ui', 'sans-serif'],
        body: ['system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
}
