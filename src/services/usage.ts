import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useEffect } from 'react';
import { AppState } from 'react-native';

export const ID_KEY = 'faltou:install-id';
export const DAY_KEY = 'faltou:ping-day';
const TIMEOUT_MS = 60_000;

let sending = false;

function randomId(): string {
  return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

async function installId(): Promise<string> {
  const saved = await AsyncStorage.getItem(ID_KEY);
  if (saved) return saved;
  const id = randomId();
  await AsyncStorage.setItem(ID_KEY, id);
  return id;
}

async function post(url: string, body: object): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    return response.ok;
  } finally {
    clearTimeout(timer);
  }
}

export async function sendPing(now = new Date()): Promise<void> {
  const base = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
  const version = Constants.expoConfig?.version;
  if (!base || !version || sending) return;
  sending = true;
  try {
    const day = now.toDateString();
    if ((await AsyncStorage.getItem(DAY_KEY)) === day) return;
    const sent = await post(`${base}/v1/ping`, { id: await installId(), version });
    if (sent) await AsyncStorage.setItem(DAY_KEY, day);
  } catch {
    return;
  } finally {
    sending = false;
  }
}

export function useUsagePing(): void {
  useEffect(() => {
    void sendPing();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void sendPing();
    });
    return () => subscription.remove();
  }, []);
}
