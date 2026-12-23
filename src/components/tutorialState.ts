import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

const KEY = 'faltou:tutorial';
let open = false;
const listeners = new Set<() => void>();

const set = (next: boolean) => {
  open = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export async function loadTutorial() {
  const seen = await AsyncStorage.getItem(KEY).catch(() => 'seen');
  if (!seen) set(true);
}

export const showTutorial = () => set(true);

export function closeTutorial() {
  set(false);
  AsyncStorage.setItem(KEY, 'seen').catch(() => undefined);
}

export const useTutorialOpen = () => useSyncExternalStore(subscribe, () => open);
