/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        glass: {
          light: 'rgba(255, 255, 255, 0.1)',
          medium: 'rgba(255, 255, 255, 0.2)',
          border: 'rgba(255, 255, 255, 0.15)',
        },
        primary: {
          500: '#00F0FF',
          600: '#00D1FF',
          glow: 'rgba(0, 240, 255, 0.5)',
        }
      },
      boxShadow: {
        '3d-light': '0 8px 32px 0 rgba(31, 38, 135, 0.1), inset 0 1px 1px rgba(255, 255, 255, 0.4)',
        '3d-dark': '0 8px 32px 0 rgba(0, 0, 0, 0.3), inset 0 1px 1px rgba(255, 255, 255, 0.1)',
        '3d-glow': '0 0 20px rgba(0, 240, 255, 0.3), inset 0 1px 1px rgba(255, 255, 255, 0.2)',
        'neon': '0 0 10px theme("colors.primary.500"), 0 0 20px theme("colors.primary.500")',
      },
      backgroundImage: {
        'mesh-dark': 'radial-gradient(at 0% 0%, hsla(253,16%,7%,1) 0, transparent 50%), radial-gradient(at 50% 0%, hsla(225,39%,30%,1) 0, transparent 50%), radial-gradient(at 100% 0%, hsla(339,49%,30%,1) 0, transparent 50%)',
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-20px)' },
        }
      }
    },
  },
  plugins: [],
}
