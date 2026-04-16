import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'council-black': '#0d0d0f',
        'council-dark': '#13131a',
        'council-card': '#1a1a24',
        'council-border': '#2a2a3a',
        'blood-red': '#8b1a1a',
        'blood-red-light': '#c0392b',
        'blood-red-glow': '#ff2d2d',
        'gold': '#c9a84c',
        'gold-light': '#e8c96b',
        'faithful-blue': '#1a3a5c',
        'faithful-blue-light': '#2d6ea8',
        'traitor-red': '#3a1a1a',
        'silver': '#9aa3b2',
        'silver-light': '#c8d0dc',
      },
      fontFamily: {
        serif: ['Playfair Display', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out forwards',
        'fade-in-scale': 'fadeInScale 0.8s ease-out forwards',
        'glow-pulse': 'glowPulse 2s ease-in-out infinite',
        'gold-glow': 'goldGlow 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fadeInScale: {
          from: { opacity: '0', transform: 'scale(0.95)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        glowPulse: {
          '0%, 100%': { textShadow: '0 0 20px rgba(139,26,26,0.5)' },
          '50%': { textShadow: '0 0 40px rgba(192,57,43,0.9), 0 0 80px rgba(139,26,26,0.4)' },
        },
        goldGlow: {
          '0%, 100%': { textShadow: '0 0 20px rgba(201,168,76,0.4)' },
          '50%': { textShadow: '0 0 40px rgba(232,201,107,0.8), 0 0 60px rgba(201,168,76,0.3)' },
        },
      },
    },
  },
  plugins: [],
}
export default config
