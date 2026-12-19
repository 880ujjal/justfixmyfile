import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        lavender: {
          canvas: '#F3EFFE',
          sidebar: '#FAF8FF',
          border: '#E2D9F3',
          tint: '#EDE9FE',
          ink: '#1E1633',
          muted: '#5B4F7A',
          accent: '#6D28D9',
          accentHover: '#5B21B6',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
