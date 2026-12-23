import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Appearance, Platform } from 'react-native';

export const THEME_KEY = 'faltou:theme';

export type ThemeMode = 'auto' | 'light' | 'dark';

let mode: ThemeMode = 'auto';
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getThemeMode(): ThemeMode {
  return mode;
}

/** Vale para o `useColorScheme` e para as variáveis do NativeWind. Na web o app só segue o sistema. */
function apply(next: ThemeMode): void {
  mode = next;
  if (Platform.OS !== 'web') Appearance.setColorScheme(next === 'auto' ? 'unspecified' : next);
  listeners.forEach((listener) => listener());
}

export async function loadThemeMode(): Promise<void> {
  const saved = await AsyncStorage.getItem(THEME_KEY).catch(() => null);
  if (saved === 'light' || saved === 'dark') apply(saved);
}

export async function saveThemeMode(next: ThemeMode): Promise<void> {
  apply(next);
  await AsyncStorage.setItem(THEME_KEY, next);
}

export function useThemeMode(): ThemeMode {
  return useSyncExternalStore(subscribe, getThemeMode);
}
