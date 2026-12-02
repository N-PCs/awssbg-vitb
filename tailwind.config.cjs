/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ice: '#F8FAFD',
        frost: '#D8E3F2',
        slatecloud: '#8A9EBC',
        cobalt: '#2B5797',
        navy: '#1B2C4E',
        ink: '#232F3E',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        devanagari: ['"Rozha One"', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      fontWeight: {
        black: '900',
      },
      animation: {
        'scroll-up': 'scroll-up 30s linear infinite',
        'fade-in': 'fadeIn 0.8s ease forwards',
      },
      keyframes: {
        'scroll-up': {
          '0%': { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(-50%)' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(30px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
