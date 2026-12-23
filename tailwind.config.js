const c = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  // Sem isto a web lança erro ao abrir; as cores continuam vindo da media query do global.css.
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: '#2A3BC4', 'on-brand': '#FFFFFF',
        bg: c('bg'), surface: c('surface'), surface2: c('surface2'), ink: c('ink'), muted: c('muted'),
        line: c('line'), field: c('field'), primary: c('primary'), 'on-primary': c('on-primary'), tag: c('tag'),
        'on-tag': c('on-tag'), missing: c('missing'), 'missing-soft': c('missing-soft'), ok: c('ok'),
      },
      borderRadius: { tag: '6px', control: '12px', card: '16px', sheet: '24px' },
      fontSize: {
        caption: ['14px', '20px'], body: ['16px', '22px'], item: ['17px', '22px'], heading: ['22px', '28px'],
        title: ['28px', '32px'], total: ['44px', '48px'],
      },
      spacing: { touch: '48px', action: '56px' },
    },
  },
  plugins: [],
};
