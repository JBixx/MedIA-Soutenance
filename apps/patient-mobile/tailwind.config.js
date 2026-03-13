/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './App.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#6C63FF',
          light: '#8F87FF',
          dark: '#5B52E8',
          50: '#F5F4FF',
          100: '#ECEAFF',
          500: '#6C63FF',
          600: '#5B52E8',
          700: '#4A41D7',
        },
        accent: {
          blue: '#4F46E5',
          pink: '#EC4899',
        },
        neutral: {
          background: '#F8F9FA',
          card: '#FFFFFF',
        },
        text: {
          primary: '#1F2937',
          secondary: '#6B7280',
          light: '#9CA3AF',
        },
        success: '#10B981',
        warning: '#F59E0B',
        danger: '#EF4444',
        emergency: '#DC2626',
        star: '#FBBF24',
      },
      borderRadius: {
        'xl': '16px',
        '2xl': '20px',
        '3xl': '24px',
        '4xl': '28px',
      },
      fontSize: {
        'xs': '12px',
        'sm': '14px',
        'base': '16px',
        'lg': '18px',
        'xl': '20px',
        '2xl': '24px',
        '3xl': '30px',
        '4xl': '36px',
      },
    },
  },
  plugins: [],
};
