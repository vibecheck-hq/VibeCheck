/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // 60% — Deep obsidian canvas & stepped cards
        void: {
          950: '#090B10',
          900: '#0E1118',
          800: '#121620',
          700: '#1E2536',
          600: '#2E374D',
        },
        // 30% — High-contrast text & muted labels (WCAG AAA)
        steel: {
          100: '#F3F5F8',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
        },
        // 7% — Electric mint-teal brand & free Decode CTA
        pulse: {
          400: '#34E8B5',
          500: '#10D9A0',
          600: '#0BB585',
        },
        // 3% — Semantic flags & warm amber-gold 99p upsell
        signal: {
          green: '#10B981',
          amber: '#F59E0B',
          amberHover: '#FBBF24',
          red: '#F43F5E',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
