/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50:  '#eef2f8',
          100: '#d5e0ef',
          200: '#aabfdf',
          300: '#7899c5',
          400: '#4d78b0',
          500: '#2d5e99',
          600: '#1e4a7a',
          700: '#163861',
          800: '#0f2847',
          900: '#0F1F3D',
          950: '#080F1E',
        },
        gold: {
          50:  '#fdf9ee',
          100: '#faf0d0',
          200: '#f4df9e',
          300: '#eec96b',
          400: '#e8b63d',
          500: '#C8A84B',
          600: '#a8851f',
          700: '#87681a',
          800: '#6e521c',
          900: '#5d461c',
        },
        cream: '#F0EDE6',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'serif'],
        body:    ['"DM Sans"', 'sans-serif'],
        mono:    ['"DM Mono"', 'monospace'],
      },
      boxShadow: {
        'card': '0 2px 8px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        'card-hover': '0 8px 24px rgba(0,0,0,0.1), 0 2px 8px rgba(0,0,0,0.06)',
        'gold': '0 4px 14px rgba(200,168,75,0.35)',
      },
      borderRadius: {
        'xl':  '12px',
        '2xl': '16px',
        '3xl': '20px',
      },
    },
  },
  plugins: [],
};
