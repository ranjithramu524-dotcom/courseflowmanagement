/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        obsidian: {
          50: '#FFF1F3',
          100: '#FFE1E6',
          700: '#2A181D',
          800: '#1D1014',
          900: '#13090C',
          950: '#0B0507',
        },
        crimson: {
          50: '#FFF1F3',
          100: '#FFE1E6',
          200: '#FEC7D0',
          300: '#FDA4B3',
          400: '#F43F5E',
          500: '#E11D48',
          600: '#C8102E',
          700: '#9F0E26',
          800: '#7F0D22',
          900: '#4C0519',
        },
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(19, 9, 12, 0.08)',
        'glass-dark': '0 8px 32px 0 rgba(0, 0, 0, 0.5)',
        crimson: '0 10px 30px -8px rgba(200, 16, 46, 0.45)',
      },
      keyframes: {
        'fade-slide-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
      animation: {
        'fade-slide-up': 'fade-slide-up 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
