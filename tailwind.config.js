/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#000000',
        obsidian: '#08080C',
        charcoal: '#101018',
        elevated: '#161621',
        violet: {
          brand: '#8B5CF6',
          highlight: '#A78BFA',
        },
        blue: {
          brand: '#3B82F6',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #8B5CF6 0%, #3B82F6 100%)',
        'brand-gradient-r': 'linear-gradient(90deg, #8B5CF6 0%, #3B82F6 100%)',
      },
      boxShadow: {
        glow: '0 0 28px rgba(139, 92, 246, 0.35)',
        'glow-sm': '0 0 14px rgba(139, 92, 246, 0.28)',
        'glow-blue': '0 0 24px rgba(59, 130, 246, 0.28)',
      },
      animation: {
        'spin-slow': 'spin 2.8s linear infinite',
        eq1: 'eqBar 0.9s ease-in-out infinite',
        eq2: 'eqBar 0.7s ease-in-out 0.2s infinite',
        eq3: 'eqBar 1.05s ease-in-out 0.35s infinite',
        eq4: 'eqBar 0.8s ease-in-out 0.1s infinite',
      },
      keyframes: {
        eqBar: {
          '0%, 100%': { transform: 'scaleY(0.28)' },
          '50%': { transform: 'scaleY(1)' },
        },
      },
    },
  },
  plugins: [],
};
