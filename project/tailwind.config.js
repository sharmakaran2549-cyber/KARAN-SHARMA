/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#eef4fb',
          100: '#d9e5f2',
          200: '#b3c9e0',
          300: '#7fa5c7',
          400: '#4d7ea8',
          500: '#2f5f88',
          600: '#1f4a6e',
          700: '#163a57',
          800: '#0f2c43',
          900: '#0a1f31',
          950: '#060f1c',
        },
        accent: {
          DEFAULT: '#22d3ee',
          soft: '#67e8f9',
        },
        violetx: {
          DEFAULT: '#8b5cf6',
          soft: '#c4b5fd',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
