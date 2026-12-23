import AsyncStorage from '@react-native-async-storage/async-storage';

import { emptyData, readData } from '../domain/data';
import type { Data } from '../domain/types';

export const STORAGE_KEY = 'faltou:v1';
export const BACKUP_KEY = 'faltou:v1:backup';

let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function isLegacy(stored: unknown): boolean {
  return (stored as { version?: unknown } | undefined)?.version === 1;
}

async function backup(raw: string): Promise<void> {
  for (let slot = 1; ; slot += 1) {
    const key = slot === 1 ? BACKUP_KEY : `${BACKUP_KEY}:${slot}`;
    const saved = await AsyncStorage.getItem(key);
    if (saved === raw) return;
    if (saved === null) return AsyncStorage.setItem(key, raw);
  }
}

type Loaded = {
  data: Data;
  /** O conteúdo salvo tinha partes ilegíveis; uma cópia foi guardada. */
  recovered: boolean;
};

async function read(): Promise<Loaded> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw === null) return { data: emptyData(), recovered: false };
  const stored = parseJson(raw);
  const { data, lossless } = readData(stored);
  // Antes de converter o formato antigo, guarda o original.
  if (!lossless || isLegacy(stored)) await backup(raw);
  return { data, recovered: !lossless };
}

export function loadState(): Promise<Loaded> {
  return enqueue(read);
}

export async function loadData(): Promise<Data> {
  return (await loadState()).data;
}

export function updateData(change: (data: Data) => Data): Promise<Data> {
  return enqueue(async () => {
    const next = change((await read()).data);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  });
}
