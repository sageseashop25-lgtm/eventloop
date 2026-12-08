/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#1a2744', light: '#2d3a5c' },
        teal: { DEFAULT: '#0d9488', light: '#14b8a6', dark: '#0f766e' },
        safe: '#16a34a',
        alert: '#dc2626',
        uncertain: '#d97706',
        surface: '#f1f5f9',
        card: '#ffffff',
      },
      fontFamily: {
        // NOTE: '-apple-system' must be quoted — unquoted, the leading "-" is
        // parsed as subtraction and the config loader throws "apple is not defined".
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(220,38,38,0.2)' },
          '50%': { boxShadow: '0 0 0 8px rgba(220,38,38,0)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s infinite',
        'slide-up': 'slideUp 0.3s ease-out',
        'fade-in': 'fadeIn 0.2s ease-out',
      },
    },
  },
  plugins: [],
}
