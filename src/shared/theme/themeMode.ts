import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Appearance, Platform } from 'react-native';

import { isPaletteId, type PaletteId } from './palettes';

export const THEME_KEY = 'faltou:theme';
export const PALETTE_KEY = 'faltou:palette';

export type ThemeMode = 'auto' | 'light' | 'dark';

let mode: ThemeMode = 'auto';
let palette: PaletteId = 'azul';
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getThemeMode(): ThemeMode {
  return mode;
}

function getPalette(): PaletteId {
  return palette;
}

function applyPalette(next: PaletteId): void {
  palette = next;
  listeners.forEach((listener) => listener());
}

function apply(next: ThemeMode): void {
  mode = next;
  if (Platform.OS !== 'web') Appearance.setColorScheme(next === 'auto' ? 'unspecified' : next);
  listeners.forEach((listener) => listener());
}

export async function loadThemeMode(): Promise<void> {
  const saved = await AsyncStorage.getItem(THEME_KEY).catch(() => null);
  if (saved === 'light' || saved === 'dark') apply(saved);
  const colors = await AsyncStorage.getItem(PALETTE_KEY).catch(() => null);
  if (isPaletteId(colors)) applyPalette(colors);
}

export async function saveThemeMode(next: ThemeMode): Promise<void> {
  apply(next);
  await AsyncStorage.setItem(THEME_KEY, next);
}

export async function savePalette(next: PaletteId): Promise<void> {
  applyPalette(next);
  await AsyncStorage.setItem(PALETTE_KEY, next);
}

export function usePalette(): PaletteId {
  return useSyncExternalStore(subscribe, getPalette);
}

export function useThemeMode(): ThemeMode {
  return useSyncExternalStore(subscribe, getThemeMode);
}
