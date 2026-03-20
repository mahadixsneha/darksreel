/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand:  { DEFAULT: '#ff2d55', dark: '#cc1f3f', light: '#ff6b81' },
        accent: { DEFAULT: '#7c3aed', light: '#a78bfa' },
        surface: {
          DEFAULT: '#0f0f0f',
          card:    '#161616',
          hover:   '#1e1e1e',
          border:  '#252525',
        },
      },
      fontFamily: { sans: ['DM Sans', 'system-ui', 'sans-serif'] },
      screens: { xs: '380px', sm: '640px', md: '768px', lg: '1024px', xl: '1280px' },
      borderRadius: { '3xl': '1.5rem', '4xl': '2rem' },
      animation: {
        'slide-up':    'slideUp 0.35s cubic-bezier(0.34,1.56,0.64,1)',
        'slide-down':  'slideDown 0.25s ease-in',
        'fade-in':     'fadeIn 0.2s ease',
        'scale-in':    'scaleIn 0.2s cubic-bezier(0.34,1.56,0.64,1)',
        'drawer-up':   'drawerUp 0.4s cubic-bezier(0.22,1,0.36,1)',
        'drawer-down': 'drawerDown 0.3s ease-in',
        'spin-slow':   'spin 2s linear infinite',
      },
      keyframes: {
        slideUp:    { from: { opacity: 0, transform: 'translateY(16px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        slideDown:  { from: { opacity: 1, transform: 'translateY(0)' },   to: { opacity: 0, transform: 'translateY(16px)' } },
        fadeIn:     { from: { opacity: 0 }, to: { opacity: 1 } },
        scaleIn:    { from: { opacity: 0, transform: 'scale(0.92)' }, to: { opacity: 1, transform: 'scale(1)' } },
        drawerUp:   { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
        drawerDown: { from: { transform: 'translateY(0)' },    to: { transform: 'translateY(100%)' } },
      },
    },
  },
  plugins: [],
}
