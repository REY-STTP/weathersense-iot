import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"SF Pro Display"',
          '"SF Pro Text"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Inter"',
          'system-ui',
          'sans-serif',
        ],
        sf: [
          '"SF Pro Display"',
          '"SF Pro Text"',
          '-apple-system',
          'BlinkMacSystemFont',
          'sans-serif',
        ],
      },
      colors: {
        navy: {
          700: '#27366b',
          800: '#1b2754',
          900: '#131d42',
          950: '#0b122b',
        },
        lavender: {
          50: '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
        },
      },
      boxShadow: {
        glass: '0 14px 40px -10px rgba(42, 65, 165, 0.16), inset 0 1.5px 1px rgba(255, 255, 255, 0.72)',
        'glass-lg': '0 24px 62px -14px rgba(32, 52, 148, 0.22), inset 0 1.5px 1.5px rgba(255, 255, 255, 0.80)',
        'glass-dark': '0 18px 46px -12px rgba(2, 6, 23, 0.62), inset 0 1px 1px rgba(255, 255, 255, 0.16)',
        'liquid-scenic':
          '0 22px 54px -16px rgba(6, 12, 32, 0.42), inset 0 1.5px 1px rgba(255, 255, 255, 0.56), inset 0 -1px 1px rgba(255, 255, 255, 0.14)',
        'btn-glow': '0 10px 26px -6px rgba(92, 107, 245, 0.55)',
      },
      animation: {
        'float-slow': 'floatOrb 16s ease-in-out infinite',
        'float-medium': 'floatOrbReverse 12s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 3s ease-in-out infinite',
        'ken-burns': 'kenBurns 26s ease-in-out infinite alternate',
      },
      keyframes: {
        floatOrb: {
          '0%, 100%': { transform: 'translate3d(0px, 0px, 0) scale(1)' },
          '33%': { transform: 'translate3d(24px, -28px, 0) scale(1.06)' },
          '66%': { transform: 'translate3d(-18px, 18px, 0) scale(0.96)' },
        },
        floatOrbReverse: {
          '0%, 100%': { transform: 'translate3d(0px, 0px, 0) scale(1)' },
          '33%': { transform: 'translate3d(-26px, 22px, 0) scale(0.95)' },
          '66%': { transform: 'translate3d(20px, -16px, 0) scale(1.05)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
        kenBurns: {
          '0%': { transform: 'scale(1.0) translate3d(0, 0, 0)' },
          '100%': { transform: 'scale(1.06) translate3d(-0.8%, -0.6%, 0)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
