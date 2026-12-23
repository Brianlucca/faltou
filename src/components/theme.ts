import { useColorScheme } from 'react-native';

import { paletteColors, type Colors } from './palettes';
import { usePalette } from './themeMode';

export type Tone = keyof Colors;

export function useColors(): Colors {
  return paletteColors(usePalette(), useColorScheme() === 'dark');
}
