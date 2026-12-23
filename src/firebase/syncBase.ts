import AsyncStorage from '@react-native-async-storage/async-storage';

import { allPurchases, readData } from '../domain/data';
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

export function saveBase(uid: string, data: Data): Promise<void> {
  return AsyncStorage.setItem(key(uid), JSON.stringify(data));
}

export function clearBase(uid: string): Promise<void> {
  return AsyncStorage.removeItem(key(uid));
}
