import { cssVariables, PALETTES, paletteColors, type Colors } from './palettes';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

const TEXT: [keyof Colors, (keyof Colors)[]][] = [
  ['ink', ['bg', 'surface', 'surface2', 'missingSoft']],
  ['muted', ['bg', 'surface', 'surface2']],
  ['primary', ['bg', 'surface']],
  ['onPrimary', ['primary']],
  ['onTag', ['tag']],
  ['missing', ['bg', 'surface', 'missingSoft']],
  ['ok', ['bg', 'surface']],
];

const themes = PALETTES.flatMap((palette) => [
  [`${palette.id} claro`, palette.light] as const,
  [`${palette.id} escuro`, palette.dark] as const,
]);

describe('paletas', () => {
  it.each(themes)('%s tem contraste AA', (_name, colors) => {
    const failures = TEXT.flatMap(([text, backgrounds]) =>
      backgrounds.filter((bg) => contrast(colors[text], colors[bg]) < 4.5).map((bg) => `${text} em ${bg}`),
    );
    expect(failures).toEqual([]);
    expect(contrast(colors.field, colors.surface)).toBeGreaterThanOrEqual(3);
  });

  it('gera as variáveis do tema', () => {
    expect(cssVariables(paletteColors('azul', false))).toMatchObject({
      '--primary': '42 59 196',
      '--on-primary': '255 255 255',
      '--missing-soft': '252 233 230',
    });
  });
});
