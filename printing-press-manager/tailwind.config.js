/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Segoe UI Variable'", "'Segoe UI'", 'system-ui', '-apple-system', 'sans-serif'],
        mono: ["'Cascadia Code'", "'Consolas'", "'Courier New'", 'monospace'],
      },
      colors: {
        mica: {
          light: '#F3F3F3',
          dark: '#202020',
        },
        surface: {
          light: '#FFFFFF',
          dark: '#2C2C2C',
          subtleLight: '#F9F9F9',
          subtleDark: '#272727',
          altLight: '#F0F0F0',
          altDark: '#323232',
        },
        fluent: {
          accent: '#0067C0',
          accentHover: '#005A9E',
          accentPressed: '#004E8C',
          accentDark: '#60CDFF',
          accentDarkHover: '#4CC2FF',
          borderLight: 'rgba(0, 0, 0, 0.08)',
          borderDark: 'rgba(255, 255, 255, 0.08)',
          success: '#0F7B0F',
          successBg: '#DFF6DD',
          warning: '#9D5D00',
          warningBg: '#FFF4CE',
          danger: '#C42B1C',
          dangerBg: '#FDE7E9',
        },
      },
      boxShadow: {
        'fluent-card': '0 2px 4px rgba(0, 0, 0, 0.04), 0 0 1px rgba(0, 0, 0, 0.08)',
        'fluent-flyout': '0 8px 16px rgba(0, 0, 0, 0.14), 0 0 2px rgba(0, 0, 0, 0.08)',
        'fluent-dialog': '0 24px 48px rgba(0, 0, 0, 0.22), 0 0 2px rgba(0, 0, 0, 0.12)',
      },
      borderRadius: {
        'fluent': '8px',
        'control': '4px',
      },
    },
  },
  plugins: [],
};
