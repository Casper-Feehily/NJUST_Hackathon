/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#050b13',
        panel: '#091522',
        line: '#183148',
        cyan: '#55ddff',
        mint: '#4cf0ae',
        amber: '#ffc857',
        orange: '#ff8a45',
        violet: '#a98cff',
      },
      fontFamily: {
        display: ['"DIN Alternate"', '"Avenir Next Condensed"', 'sans-serif'],
        mono: ['"SFMono-Regular"', 'Menlo', 'Consolas', 'monospace'],
        sans: ['"PingFang SC"', '"Hiragino Sans GB"', 'Microsoft YaHei', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
