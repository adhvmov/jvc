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
        primary: {
          DEFAULT: '#0B69FF',
          dark: '#003A8C',
          light: '#60A5FA',
          lighter: '#DBEAFE',
        },
        accent: {
          DEFAULT: '#60A5FA',
          dark: '#3B82F6',
        },
      },
      fontFamily: {
        sans: ['Poppins', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'card': '12px',
      },
      boxShadow: {
        'card': '0 4px 6px -1px rgba(11, 105, 255, 0.1), 0 2px 4px -1px rgba(11, 105, 255, 0.06)',
        'card-hover': '0 20px 25px -5px rgba(11, 105, 255, 0.1), 0 10px 10px -5px rgba(11, 105, 255, 0.04)',
      },
      backgroundImage: {
        'gradient-primary': 'linear-gradient(135deg, #0B69FF 0%, #003A8C 100%)',
        'gradient-hero': 'linear-gradient(135deg, #0B69FF 0%, #60A5FA 50%, #003A8C 100%)',
      },
    },
  },
  plugins: [],
}
export default config

