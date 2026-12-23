export type PaletteId = 'azul' | 'feira' | 'acai' | 'mar' | 'grafite';

const AZUL_LIGHT = {
  bg: '#EEF1EA', surface: '#FFFFFF', surface2: '#E3E8DF', ink: '#15201B', muted: '#4F5D56', line: '#CBD3C8',
  field: '#6F7D74', primary: '#2A3BC4', onPrimary: '#FFFFFF', tag: '#FFD23F', onTag: '#1C1A05',
  missing: '#B3261E', missingSoft: '#FCE9E6', ok: '#1C6B45', white: '#FFFFFF',
};

export type Colors = typeof AZUL_LIGHT;

const AZUL_DARK: Colors = {
  bg: '#0F1512', surface: '#18201C', surface2: '#222C26', ink: '#ECF2ED', muted: '#A3B1A9', line: '#2F3B34',
  field: '#718278', primary: '#9AA8FF', onPrimary: '#0E1440', tag: '#FFD23F', onTag: '#1C1A05',
  missing: '#FF9085', missingSoft: '#3A1D1A', ok: '#6FD3A0', white: '#FFFFFF',
};

type Palette = { id: PaletteId; name: string; light: Colors; dark: Colors };

export const PALETTES: Palette[] = [
  { id: 'azul', name: 'Azul e amarelo (padrão)', light: AZUL_LIGHT, dark: AZUL_DARK },
  {
    id: 'feira',
    name: 'Feira',
    light: {
      ...AZUL_LIGHT, bg: '#F2F2E8', surface2: '#E8E8DA', ink: '#1B1F14', muted: '#545A46', line: '#D2D4C0',
      field: '#747862', primary: '#1C6B3A', tag: '#FFC43D', onTag: '#241600',
    },
    dark: {
      ...AZUL_DARK, bg: '#12140D', surface: '#1D2016', surface2: '#282C1F', ink: '#EEF1E4', muted: '#AAB098',
      line: '#373C2B', field: '#7A8066', primary: '#80D696', onPrimary: '#072812', tag: '#FFC43D', onTag: '#241600',
    },
  },
  {
    id: 'acai',
    name: 'Açaí',
    light: {
      ...AZUL_LIGHT, bg: '#F3EFF6', surface2: '#E9E2EE', ink: '#1D1424', muted: '#594C64', line: '#D4C9DD',
      field: '#7A6C87', primary: '#6D288C',
    },
    dark: {
      ...AZUL_DARK, bg: '#140F19', surface: '#1F1826', surface2: '#2B2234', ink: '#F1EBF6', muted: '#B2A6BE',
      line: '#3C3148', field: '#807190', primary: '#D6A4F0', onPrimary: '#300A42',
    },
  },
  {
    id: 'mar',
    name: 'Mar',
    light: {
      ...AZUL_LIGHT, bg: '#EDF2F3', surface2: '#E0E9EB', ink: '#101E22', muted: '#465A5F', line: '#C4D4D7',
      field: '#677A80', primary: '#006470', tag: '#FFB26B', onTag: '#2A1200',
    },
    dark: {
      ...AZUL_DARK, bg: '#0C1416', surface: '#151F22', surface2: '#1F2B2F', ink: '#E7F1F3', muted: '#9EB2B6',
      line: '#2D3D42', field: '#6C8288', primary: '#6ED2DE', onPrimary: '#00282E', tag: '#FFB26B', onTag: '#2A1200',
    },
  },
  {
    id: 'grafite',
    name: 'Grafite',
    light: {
      ...AZUL_LIGHT, bg: '#F0F1F3', surface2: '#E4E6EA', ink: '#16191E', muted: '#505660', line: '#CCD0D6',
      field: '#717782', primary: '#2C3440',
    },
    dark: {
      ...AZUL_DARK, bg: '#101114', surface: '#1A1C20', surface2: '#25282E', ink: '#EDEFF2', muted: '#A7ADB7',
      line: '#353941', field: '#767D89', primary: '#CDD5E2', onPrimary: '#161A22',
    },
  },
];

export function isPaletteId(value: unknown): value is PaletteId {
  return PALETTES.some((palette) => palette.id === value);
}

export function paletteColors(id: PaletteId, dark: boolean): Colors {
  const palette = PALETTES.find((item) => item.id === id) ?? PALETTES[0];
  return dark ? palette.dark : palette.light;
}

function channels(hex: string): string {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)).join(' ');
}

export function cssVariables(colors: Colors): Record<string, string> {
  return Object.fromEntries(
    Object.entries(colors).map(([name, hex]) => [
      `--${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`,
      channels(hex),
    ]),
  );
}
