import AsyncStorage from '@react-native-async-storage/async-storage';

import { isRecord } from '../domain/guards';
import { parseQr } from '../domain/parseQr';

export const PENDING_KEY = 'faltou:cupom-pendente';

async function readAll(): Promise<Record<string, unknown>> {
  try {
    const saved: unknown = JSON.parse((await AsyncStorage.getItem(PENDING_KEY)) ?? '{}');
    return isRecord(saved) ? saved : {};
  } catch {
    return {};
  }
}

async function writeAll(links: Record<string, unknown>): Promise<void> {
  if (!Object.keys(links).length) return AsyncStorage.removeItem(PENDING_KEY);
  await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(links));
}

export async function savePending(purchaseId: string, url: string): Promise<void> {
  await writeAll({ ...(await readAll()), [purchaseId]: url });
}

export async function loadPending(purchaseId: string): Promise<string | null> {
  const url = (await readAll())[purchaseId];
  return typeof url === 'string' ? (parseQr(url)?.url ?? null) : null;
}

export async function clearPending(purchaseId: string): Promise<void> {
  const links = await readAll();
  delete links[purchaseId];
  await writeAll(links);
}
