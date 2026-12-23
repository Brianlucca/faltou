import { useColorScheme } from 'react-native';

const light = {
  bg: '#EEF1EA', surface: '#FFFFFF', ink: '#15201B', muted: '#4F5D56', primary: '#2A3BC4',
  onPrimary: '#FFFFFF', missing: '#B3261E', ok: '#1C6B45', white: '#FFFFFF', onTag: '#1C1A05',
};

const dark: typeof light = {
  bg: '#0F1512', surface: '#18201C', ink: '#ECF2ED', muted: '#A3B1A9', primary: '#9AA8FF',
  onPrimary: '#0E1440', missing: '#FF9085', ok: '#6FD3A0', white: '#FFFFFF', onTag: '#1C1A05',
};

export type Tone = keyof typeof light;

export function useColors() {
  return useColorScheme() === 'dark' ? dark : light;
}
