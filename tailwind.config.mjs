export default {
  darkMode: 'class',
  content: ['./src/**/*.{js,jsx,mjs}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Cormorant Garamond"', '"Noto Serif SC Variable"', 'serif'],
        sans: ['Inter', '"Noto Sans SC Variable"', 'sans-serif'],
        mono: ['"Space Mono"', 'monospace'],
      },
      colors: {
        base: '#060608',
        panel: '#0C0C10',
        ink: '#F4F2ED',
        dim: '#7D7D87',
        brass: '#CCA972',
      },
    },
  },
};
