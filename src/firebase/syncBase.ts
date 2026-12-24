import AsyncStorage from '@react-native-async-storage/async-storage';

import { allPurchases, readData } from '../domain/data';
import { same } from '../domain/same';
import type { Data } from '../domain/types';

const key = (uid: string) => `faltou:synced:${uid}`;

export function wasWiped(copy: { user: unknown; months: Map<string, unknown> }, base: Data | null): boolean {
  return copy.user === undefined && copy.months.size === 0 && base !== null && allPurchases(base).length > 0;
}

export async function readBase(uid: string): Promise<Data | null> {
  try {
    const raw = await AsyncStorage.getItem(key(uid));
    return raw === null ? null : readData(JSON.parse(raw)).data;
  } catch {
    return null;
  }
}

async function holds(uid: string, data: Data): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(key(uid));
    return raw !== null && same(JSON.parse(raw), data);
  } catch {
    return false;
  }
}

export async function saveBase(uid: string, data: Data): Promise<void> {
  if (await holds(uid, data)) return;
  await AsyncStorage.setItem(key(uid), JSON.stringify(data));
}

export function clearBase(uid: string): Promise<void> {
  return AsyncStorage.removeItem(key(uid));
}
