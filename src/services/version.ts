import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { Linking } from 'react-native';

import { readUpdate, releaseUrl, type Update } from '../domain/version';
import { excuseNextLeave } from './appLock';

export type { Update };

// A API gratuita dorme e demora a acordar.
const TIMEOUT_MS = 60_000;

/** `null` sem novidade, sem API ou em qualquer falha: o aviso nunca atrapalha o app. */
export async function checkForUpdate(): Promise<Update | null> {
  const base = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
  const current = Constants.expoConfig?.version;
  if (!base || !current) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${base}/v1/version`, { signal: controller.signal });
    return response.ok ? readUpdate(await response.json(), current) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function useUpdate(): Update | null {
  const [update, setUpdate] = useState<Update | null>(null);
  useEffect(() => {
    checkForUpdate().then(setUpdate);
  }, []);
  return update;
}

export async function openUpdate(update: Update): Promise<void> {
  const url = releaseUrl(update.url);
  if (!url) return;
  excuseNextLeave();
  await Linking.openURL(url);
}
